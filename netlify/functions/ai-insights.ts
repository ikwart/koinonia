import { handleAiInsightsRequest } from '../../server/aiInsightsService.ts';

interface NetlifyEvent {
  httpMethod: string;
  headers?: Record<string, string | undefined>;
  body?: string | null;
  isBase64Encoded?: boolean;
}

function getHeader(
  headers: Record<string, string | undefined>,
  name: string
): string | undefined {
  const target = name.toLowerCase();
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) return v;
  }
  return undefined;
}

function extractNetlifyClientIp(headers: Record<string, string | undefined>): string {
  const nfIp = getHeader(headers, 'x-nf-client-connection-ip');
  if (nfIp && nfIp.trim()) return nfIp.trim();

  const forwarded = getHeader(headers, 'x-forwarded-for');
  if (forwarded && forwarded.trim()) return forwarded.split(',')[0].trim();

  const clientIp = getHeader(headers, 'client-ip');
  if (clientIp && clientIp.trim()) return clientIp.trim();

  return 'unknown';
}

export async function handler(event: NetlifyEvent) {
  const headers = event.headers || {};
  const rawBody = event.body
    ? event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body
    : '';

  try {
    const result = await handleAiInsightsRequest({
      method: event.httpMethod || 'POST',
      headers,
      rawBody,
      clientIp: extractNetlifyClientIp(headers),
    });

    return {
      statusCode: result.status,
      headers: result.headers,
      body: result.body,
    };
  } catch {
    return {
      statusCode: 500,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      },
      body: JSON.stringify({
        error: 'Unable to process AI insights request right now.',
      }),
    };
  }
}
