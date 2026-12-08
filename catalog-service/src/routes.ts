import { Router } from 'express';
import { bookController } from './controllers/bookController';
import { BookRepository } from './models/bookRepository';

// Маршрутизация (C в MVC)
export function buildRoutes(repo: BookRepository): Router {
  const r = Router();
  const c = bookController(repo);
  r.get('/books', c.list);
  r.post('/books', c.create);
  r.get('/books/:id', c.get);
  r.put('/books/:id', c.update);
  r.delete('/books/:id', c.remove);
  r.post('/books/:id/reserve', c.reserve);
  r.post('/books/:id/release', c.release);
  return r;
}
