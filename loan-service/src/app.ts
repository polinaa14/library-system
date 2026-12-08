import express from 'express';
import { Deps } from './deps';
import { errorHandler } from './http';
import { buildRoutes } from './routes';

export function createApp(deps: Deps): express.Express {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'loan-service' }));
  app.use(buildRoutes(deps));
  app.use(errorHandler);
  return app;
}
