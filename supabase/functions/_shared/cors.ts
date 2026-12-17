const ALLOWED_STATIC_ORIGIN_SUFFIXES = ['.run.app', '.netlify.app'];

function isAllowedOrigin(origin: string): boolean {
  if (!origin) return false;
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    const configuredOrigins = [
      Deno.env.get('ALLOWED_ORIGINS') || '',
      Deno.env.get('SITE_URL') || '',
      Deno.env.get('APP_URL') || '',
    ]
      .join(',')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    for (const allowed of configuredOrigins) {
      try {
        const allowedUrl = new URL(allowed);
        if (allowedUrl.origin === parsed.origin) return true;
      } catch {
        if (allowed === parsed.origin) return true;
      }
    }

    if (
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      ALLOWED_STATIC_ORIGIN_SUFFIXES.some((suffix) => parsed.hostname.endsWith(suffix))
    ) {
      return true;
    }

    return false;
  } catch {
    return false;
  }
}

export function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const fallbackOrigin = (Deno.env.get('SITE_URL') || Deno.env.get('APP_URL') || '').trim();

  const allowOrigin = isAllowedOrigin(origin)
    ? origin
    : fallbackOrigin && isAllowedOrigin(fallbackOrigin)
    ? new URL(fallbackOrigin).origin
    : '';

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };

  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }

  return headers;
}

export function jsonResponse(
  req: Request,
  status: number,
  body: Record<string, unknown>
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...buildCorsHeaders(req),
      'Content-Type': 'application/json',
    },
  });
}

export function resolveSafeInviteRedirectUrl(req: Request, requestedRedirect?: string): string | undefined {
  const candidates = [
    requestedRedirect?.trim() || '',
    req.headers.get('origin') || '',
    Deno.env.get('SITE_URL') || '',
    Deno.env.get('APP_URL') || '',
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      const parsed = new URL(candidate);
      if (isAllowedOrigin(parsed.origin)) {
        return `${parsed.origin}/accept-invite`;
      }
    } catch {
      // ignore invalid URL candidate
    }
  }

  const configuredBase = (Deno.env.get('SITE_URL') || Deno.env.get('APP_URL') || '').trim();
  if (configuredBase) {
    try {
      const parsed = new URL(configuredBase);
      return `${parsed.origin}/accept-invite`;
    } catch {
      return undefined;
    }
  }

  return undefined;
}
