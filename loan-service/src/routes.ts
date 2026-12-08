import { Router } from 'express';
import { loanController } from './controllers/loanController';
import { Deps } from './deps';

// Маршрутизация (C в MVC)
export function buildRoutes(deps: Deps): Router {
  const r = Router();
  const c = loanController(deps);
  r.get('/loans', c.list);
  r.post('/loans', c.borrow);
  r.post('/loans/:id/return', c.giveBack);
  return r;
}
