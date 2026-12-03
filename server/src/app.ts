import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { apiRouter } from './routes';
import { errorHandler, notFoundHandler } from './middleware/errors';
import { apiLimiter } from './middleware/rateLimit';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false, // the SPA is served separately (Vite / static host)
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || config.corsOrigins.includes(origin) || config.env !== 'production') {
          callback(null, true);
          return;
        }
        callback(new Error(`Origin ${origin} is not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    }),
  );

  app.use(express.json({ limit: '256kb' }));
  app.use(express.urlencoded({ extended: false, limit: '64kb' }));

  // Lightweight request log (no noisy bodies, no secrets).
  app.use((req, res, next) => {
    const started = Date.now();
    res.on('finish', () => {
      if (req.path === '/api/health') return;
      const ms = Date.now() - started;
      console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${ms}ms`);
    });
    next();
  });

  app.use('/api', apiLimiter, apiRouter);

  // Single-process deployment: serve the built SPA when it exists.
  // In development the Vite dev server handles the client instead.
  const clientDist = path.resolve(__dirname, '../../client/dist');
  const hasClientBuild = fs.existsSync(path.join(clientDist, 'index.html'));

  if (!hasClientBuild) {
    // API-only mode (e.g. `npm run dev` with Vite, or a split deployment).
    app.get('/', (_req, res) => {
      res.json({
        name: 'RailSeva API',
        version: '1.0.0',
        docs: '/api/meta',
        health: '/api/health',
        disclaimer: 'Independent demo project. Not affiliated with IRCTC or Indian Railways.',
      });
    });
  }

  if (hasClientBuild) {
    app.use(express.static(clientDist, { index: false, maxAge: '1h' }));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(clientDist, 'index.html'));
    });
    console.log(`[RailSeva] serving client build from ${clientDist}`);
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
