import express from 'express';
import { errorHandler } from './http';
import { BookRepository } from './models/bookRepository';
import { buildRoutes } from './routes';

export function createApp(repo: BookRepository): express.Express {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'catalog-service' }));
  app.use(buildRoutes(repo));
  app.use(errorHandler);
  return app;
}
