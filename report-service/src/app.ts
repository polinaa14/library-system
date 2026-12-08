import express from 'express';
import { CatalogClient, LoanClient } from './clients';
import { errorHandler, wrap } from './http';
import { popularBooks, summary } from './reports';

export function createApp(loans: LoanClient, catalog: CatalogClient): express.Express {
  const app = express();
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'report-service' }));

  // Самые популярные книги по числу выдач
  app.get(
    '/reports/popular-books',
    wrap(async (req, res) => {
      const limit = Math.min(Math.max(Number(req.query.limit ?? 5) || 5, 1), 50);
      res.json(popularBooks(await loans.list(), limit));
    }),
  );

  // Просроченные выдачи
  app.get(
    '/reports/overdue',
    wrap(async (_req, res) => {
      res.json(await loans.list('OVERDUE'));
    }),
  );

  // Сводка для панели библиотекаря
  app.get(
    '/reports/summary',
    wrap(async (_req, res) => {
      const [books, all] = await Promise.all([catalog.list(), loans.list()]);
      res.json(summary(books, all));
    }),
  );

  app.use(errorHandler);
  return app;
}
