import express from 'express';
import { errorHandler } from './http';
import { UserRepository } from './models/userRepository';
import { buildRoutes } from './routes';

export function createApp(repo: UserRepository, secret: string): express.Express {
  const app = express();
  app.use(express.json());
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'user-service' }));
  app.use(buildRoutes(repo, secret));
  app.use(errorHandler);
  return app;
}
