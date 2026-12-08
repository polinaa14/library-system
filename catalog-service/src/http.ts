import { NextFunction, Request, RequestHandler, Response } from 'express';

// Ошибка с HTTP-статусом, превращается в JSON {error} обработчиком ниже
export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

// Обёртка для async-контроллеров (Express 4 сам не ловит отклонённые промисы)
export const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    fn(req, res).catch(next);
  };

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message });
    return;
  }
  console.error(err);
  res.status(500).json({ error: 'Внутренняя ошибка сервиса' });
}
