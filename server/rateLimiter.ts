export interface RateLimitRule {
  name: string;
  key: string;
  limit: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  serviceUnavailable?: boolean;
  retryAfterSeconds: number;
  remaining: number;
  limit: number;
  backend: 'upstash-redis' | 'in-memory';
  violatedRule?: string;
}

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();
let lastPruneMs = 0;

function pruneExpiredMemoryBuckets(nowMs: number) {
  if (nowMs - lastPruneMs < 60_000 && memoryBuckets.size < 2000) return;
  lastPruneMs = nowMs;
  for (const [key, bucket] of memoryBuckets.entries()) {
    if (bucket.resetAtMs <= nowMs) {
      memoryBuckets.delete(key);
    }
  }
}

function checkMemoryRateLimit(rule: RateLimitRule): RateLimitResult {
  const nowMs = Date.now();
  pruneExpiredMemoryBuckets(nowMs);

  const windowMs = rule.windowSeconds * 1000;
  const existing = memoryBuckets.get(rule.key);

  if (!existing || existing.resetAtMs <= nowMs) {
    memoryBuckets.set(rule.key, {
      count: 1,
      resetAtMs: nowMs + windowMs,
    });
    return {
      allowed: true,
      retryAfterSeconds: rule.windowSeconds,
      remaining: Math.max(0, rule.limit - 1),
      limit: rule.limit,
      backend: 'in-memory',
    };
  }

  existing.count += 1;
  const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAtMs - nowMs) / 1000));
  const allowed = existing.count <= rule.limit;

  return {
    allowed,
    retryAfterSeconds,
    remaining: Math.max(0, rule.limit - existing.count),
    limit: rule.limit,
    backend: 'in-memory',
    violatedRule: allowed ? undefined : rule.name,
  };
}

function isValidUpstashUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

async function checkUpstashRule(
  redisUrl: string,
  redisToken: string,
  rule: RateLimitRule
): Promise<{ ok: true; result: RateLimitResult } | { ok: false }> {
  if (!isValidUpstashUrl(redisUrl)) {
    console.error('[RateLimiter] Upstash REST URL is invalid.');
    return { ok: false };
  }

  const cleanUrl = redisUrl.replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2500);

  try {
    // Atomic fixed-window counter: INCR key, and read TTL in the same pipeline
    const pipelineRes = await fetch(`${cleanUrl}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${redisToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify([
        ['INCR', rule.key],
        ['TTL', rule.key],
      ]),
      signal: controller.signal,
    });

    if (!pipelineRes.ok) {
      console.error('[RateLimiter] Upstash pipeline returned HTTP status:', pipelineRes.status);
      return { ok: false };
    }

    const results = (await pipelineRes.json()) as Array<{ result?: unknown; error?: string }>;
    if (
      !Array.isArray(results) ||
      results.length < 2 ||
      Boolean(results[0]?.error) ||
      Boolean(results[1]?.error)
    ) {
      console.error('[RateLimiter] Upstash pipeline returned an invalid or error payload.');
      return { ok: false };
    }

    const count = Number(results[0]?.result);
    let ttl = Number(results[1]?.result);

    if (!Number.isFinite(count) || count < 1) {
      console.error('[RateLimiter] Upstash INCR returned an unexpected value.');
      return { ok: false };
    }

    // Set expiry if key is new or missing TTL (-1)
    if (count === 1 || ttl < 0) {
      const expireRes = await fetch(`${cleanUrl}/pipeline`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${redisToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([['EXPIRE', rule.key, rule.windowSeconds]]),
        signal: controller.signal,
      });

      if (!expireRes.ok) {
        console.error('[RateLimiter] Upstash EXPIRE returned HTTP status:', expireRes.status);
        return { ok: false };
      }

      const expirePayload = (await expireRes.json()) as Array<{ result?: unknown; error?: string }>;
      if (!Array.isArray(expirePayload) || expirePayload.length < 1 || Boolean(expirePayload[0]?.error)) {
        console.error('[RateLimiter] Upstash EXPIRE returned an invalid or error payload.');
        return { ok: false };
      }

      ttl = rule.windowSeconds;
    }

    const allowed = count <= rule.limit;
    return {
      ok: true,
      result: {
        allowed,
        retryAfterSeconds: Math.max(1, Number.isFinite(ttl) && ttl > 0 ? ttl : rule.windowSeconds),
        remaining: Math.max(0, rule.limit - count),
        limit: rule.limit,
        backend: 'upstash-redis',
        violatedRule: allowed ? undefined : rule.name,
      },
    };
  } catch (err: unknown) {
    const errName =
      err instanceof Error && err.name === 'AbortError' ? 'timeout' : 'network_error';
    console.error('[RateLimiter] Upstash Redis request failed:', errName);
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function enforceRateLimits(rules: RateLimitRule[]): Promise<RateLimitResult> {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL?.trim() || '';
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim() || '';
  const hasBothUpstash = Boolean(redisUrl && redisToken);
  const hasPartialUpstash = Boolean(redisUrl) !== Boolean(redisToken);

  if (hasPartialUpstash) {
    console.error('[RateLimiter] Incomplete Upstash Redis configuration.');
    return {
      allowed: false,
      serviceUnavailable: true,
      retryAfterSeconds: 60,
      remaining: 0,
      limit: 0,
      backend: 'upstash-redis',
      violatedRule: 'rate-limiter-misconfigured',
    };
  }

  let worstRemaining = Number.POSITIVE_INFINITY;
  let correspondingLimit = 0;
  let maxRetryAfter = 0;
  let backendUsed: 'upstash-redis' | 'in-memory' = hasBothUpstash ? 'upstash-redis' : 'in-memory';

  for (const rule of rules) {
    let result: RateLimitResult;

    if (hasBothUpstash) {
      const upstashAttempt = await checkUpstashRule(redisUrl, redisToken, rule);
      if (!upstashAttempt.ok) {
        // Never silently fall back to in-memory rate limiting when Upstash is configured
        return {
          allowed: false,
          serviceUnavailable: true,
          retryAfterSeconds: 60,
          remaining: 0,
          limit: 0,
          backend: 'upstash-redis',
          violatedRule: 'rate-limiter-unavailable',
        };
      }
      result = upstashAttempt.result;
    } else {
      // Local development fallback when Upstash credentials are not configured
      result = checkMemoryRateLimit(rule);
    }

    backendUsed = result.backend;

    if (!result.allowed) {
      return result;
    }

    if (result.remaining < worstRemaining) {
      worstRemaining = result.remaining;
      correspondingLimit = result.limit;
      maxRetryAfter = result.retryAfterSeconds;
    }
  }

  return {
    allowed: true,
    retryAfterSeconds: maxRetryAfter,
    remaining: Number.isFinite(worstRemaining) ? worstRemaining : 0,
    limit: correspondingLimit,
    backend: backendUsed,
  };
}
