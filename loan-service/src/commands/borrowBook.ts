import { calcDueDate, canBorrow } from '../domain';
import { Deps } from '../deps';
import { HttpError } from '../http';
import { LoanDoc } from '../models/loanRepository';

// Команда (CQRS): оформить выдачу книги
export async function borrowBook(deps: Deps, userId: string, bookId: string, now: Date = new Date()): Promise<LoanDoc> {
  const limit = canBorrow(await deps.loans.countActive(userId));
  if (!limit.ok) throw new HttpError(409, limit.reason!);
  if (await deps.loans.hasActive(userId, bookId)) throw new HttpError(409, 'Эта книга уже выдана вам');

  // 1) резервируем экземпляр в каталоге
  const book = await deps.catalog.reserve(bookId);
  try {
    // 2) фиксируем выдачу и событие
    const loan = await deps.loans.insert({
      userId,
      bookId,
      bookTitle: book.title,
      borrowedAt: now,
      dueAt: calcDueDate(now),
      returnedAt: null,
      status: 'ACTIVE',
      fine: 0,
    });
    await deps.events.append({ type: 'LoanCreated', loanId: loan._id!.toHexString(), userId, bookId, at: now });
    return loan;
  } catch (e) {
    // Компенсация: возвращаем экземпляр, если выдачу сохранить не удалось
    await deps.catalog.release(bookId).catch((err) => console.error('Компенсация не удалась', err));
    throw e;
  }
}
