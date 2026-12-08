import { LoanStatus, resolveStatus } from '../domain';
import { LoanDoc } from '../models/loanRepository';

// Представление (V): DTO выдачи со статусом, вычисленным на момент запроса
export interface LoanDto {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  status: LoanStatus;
  fine: number;
}

export function toLoanDto(l: LoanDoc, now: Date): LoanDto {
  return {
    id: l._id!.toHexString(),
    userId: l.userId,
    bookId: l.bookId,
    bookTitle: l.bookTitle,
    borrowedAt: l.borrowedAt.toISOString(),
    dueAt: l.dueAt.toISOString(),
    returnedAt: l.returnedAt ? l.returnedAt.toISOString() : null,
    status: resolveStatus(l, now),
    fine: l.fine,
  };
}
