import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { handleAiInsightsRequest } from './server/aiInsightsService.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

// Trust first reverse proxy hop (Cloud Run / load balancer) for accurate req.ip rate limiting
app.set('trust proxy', 1);

function extractClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

// Route for authenticated, rate-limited Gemini-powered church leadership attendance analysis
app.all(
  '/api/ai-insights',
  express.text({ type: '*/*', limit: '64kb' }),
  async (req, res) => {
    try {
      const normalizedHeaders: Record<string, string | undefined> = {};
      for (const [key, value] of Object.entries(req.headers)) {
        if (typeof value === 'string') {
          normalizedHeaders[key] = value;
        } else if (Array.isArray(value) && value.length > 0) {
          normalizedHeaders[key] = value[0];
        }
      }

      const rawBody =
        typeof req.body === 'string'
          ? req.body
          : req.body && typeof req.body === 'object'
          ? JSON.stringify(req.body)
          : '';

      const result = await handleAiInsightsRequest({
        method: req.method,
        headers: normalizedHeaders,
        rawBody,
        clientIp: extractClientIp(req),
      });

      for (const [headerName, headerValue] of Object.entries(result.headers)) {
        res.setHeader(headerName, headerValue);
      }
      res.status(result.status).send(result.body);
    } catch {
      res.status(500).json({
        error: 'Unable to process AI insights request right now.',
      });
    }
  }
);

// Handle body-parser size / syntax errors on /api/* as clean JSON without leaking internals
app.use(
  '/api',
  (
    err: { status?: number; type?: string },
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err?.type === 'entity.too.large' || err?.status === 413) {
      res.status(413).json({ error: 'Request payload is too large.' });
      return;
    }
    if (err?.status === 400) {
      res.status(400).json({ error: 'Malformed request payload.' });
      return;
    }
    next(err);
  }
);

// Serve frontend in development via Vite middlewares, or static in production
if (process.env.NODE_ENV !== 'production') {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true, host: '0.0.0.0', port: 3000 },
    appType: 'spa',
  });
  app.use(vite.middlewares);
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (_req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
}

app.listen(port, () => {
  console.log(`Church Attendance Server running on http://localhost:${port}`);
});
