import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import leadsRouter from './routes/leads.routes.js';
import { LEAD_STATUSES } from './models/Lead.js';

export function createApp() {
  const app = express();

  // CORS_ORIGIN accepts a comma-separated list; omit it to allow any origin
  // (convenient in development, tighten it in production).
  const allowedOrigins = process.env.CORS_ORIGIN?.split(',').map((o) => o.trim());
  app.use(cors({ origin: allowedOrigins?.length ? allowedOrigins : '*' }));

  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    const connected = mongoose.connection.readyState === 1;
    res.status(connected ? 200 : 503).json({
      status: connected ? 'ok' : 'degraded',
      database: connected ? 'connected' : 'disconnected',
    });
  });

  // Lets the frontend render the status dropdown from the server's source of truth.
  app.get('/leads/statuses', (_req, res) => res.json({ data: LEAD_STATUSES }));

  app.use('/leads', leadsRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
