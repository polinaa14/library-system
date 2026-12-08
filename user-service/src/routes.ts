import { Router } from 'express';
import { authController } from './controllers/authController';
import { userController } from './controllers/userController';
import { UserRepository } from './models/userRepository';

// Маршрутизация (C в MVC)
export function buildRoutes(repo: UserRepository, secret: string): Router {
  const r = Router();
  const auth = authController(repo, secret);
  const users = userController(repo);
  r.post('/auth/register', auth.register);
  r.post('/auth/login', auth.login);
  r.get('/users', users.list);
  r.get('/users/:id', users.get);
  return r;
}
