import { Request } from 'express';
import { borrowBook } from '../commands/borrowBook';
import { returnBook } from '../commands/returnBook';
import { Deps } from '../deps';
import { HttpError, wrap } from '../http';
import { listLoans } from '../queries/listLoans';
import { toLoanDto } from '../views/loanView';

// Данные вызывающего приходят от gateway в заголовках (без заголовков — внутренний вызов)
const caller = (req: Request) => ({
  id: req.header('X-User-Id') ?? undefined,
  role: req.header('X-User-Role') ?? undefined,
});

export function loanController(deps: Deps) {
  return {
    borrow: wrap(async (req, res) => {
      const { userId, bookId } = req.body ?? {};
      if (typeof userId !== 'string' || typeof bookId !== 'string') throw new HttpError(400, 'Нужны userId и bookId');
      const who = caller(req);
      if (who.role === 'READER' && who.id !== userId) throw new HttpError(403, 'Нельзя оформить выдачу за другого');
      const loan = await borrowBook(deps, userId, bookId);
      res.status(201).json(toLoanDto(loan, new Date()));
    }),

    giveBack: wrap(async (req, res) => {
      const loan = await returnBook(deps, req.params.id, caller(req));
      res.json(toLoanDto(loan, new Date()));
    }),

    list: wrap(async (req, res) => {
      const who = caller(req);
      let userId = typeof req.query.userId === 'string' ? req.query.userId : undefined;
      if (who.role === 'READER') userId = who.id; // читатель видит только свои выдачи
      const status = req.query.status;
      if (status !== undefined && status !== 'ACTIVE' && status !== 'RETURNED' && status !== 'OVERDUE')
        throw new HttpError(400, 'status: ACTIVE | RETURNED | OVERDUE');
      const now = new Date();
      res.json((await listLoans(deps, { userId, status }, now)).map((l) => toLoanDto(l, now)));
    }),
  };
}
