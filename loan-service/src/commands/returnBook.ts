import { calcFine } from '../domain';
import { Deps } from '../deps';
import { HttpError } from '../http';
import { LoanDoc } from '../models/loanRepository';

export interface Requester {
  id?: string;
  role?: string;
}

// Команда (CQRS): оформить возврат книги и рассчитать штраф
export async function returnBook(deps: Deps, loanId: string, who: Requester, now: Date = new Date()): Promise<LoanDoc> {
  const loan = await deps.loans.findById(loanId);
  if (!loan) throw new HttpError(404, 'Выдача не найдена');
  if (who.role === 'READER' && loan.userId !== who.id) throw new HttpError(403, 'Нельзя вернуть чужую выдачу');
  if (loan.returnedAt) throw new HttpError(409, 'Книга уже возвращена');

  const updated = await deps.loans.markReturned(loan._id!, now, calcFine(loan.dueAt, now));
  if (!updated) throw new HttpError(409, 'Книга уже возвращена');
  try {
    await deps.catalog.release(loan.bookId);
  } catch (e) {
    await deps.loans.revertReturn(loan._id!); // каталог не принял экземпляр — откатываем
    throw e;
  }
  await deps.events.append({
    type: 'LoanReturned',
    loanId,
    userId: loan.userId,
    bookId: loan.bookId,
    at: now,
    payload: { fine: updated.fine },
  });
  return updated;
}
