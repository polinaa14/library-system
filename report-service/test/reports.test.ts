import assert from 'node:assert/strict';
import { test } from 'node:test';
import { popularBooks, summary } from '../src/reports';
import { BookDto, LoanDto } from '../src/clients';

const loan = (id: string, bookId: string, title: string, status: LoanDto['status']): LoanDto => ({
  id, userId: 'u1', bookId, bookTitle: title, borrowedAt: '', dueAt: '', returnedAt: null, status, fine: 0,
});

test('популярные книги отсортированы по числу выдач', () => {
  const loans = [loan('1', 'a', 'A', 'ACTIVE'), loan('2', 'b', 'B', 'RETURNED'), loan('3', 'b', 'B', 'ACTIVE')];
  const top = popularBooks(loans, 5);
  assert.equal(top[0].bookId, 'b');
  assert.equal(top[0].loansCount, 2);
});

test('limit ограничивает размер отчёта', () => {
  const loans = [loan('1', 'a', 'A', 'ACTIVE'), loan('2', 'b', 'B', 'ACTIVE'), loan('3', 'c', 'C', 'ACTIVE')];
  assert.equal(popularBooks(loans, 2).length, 2);
});

test('сводка считает активные и просроченные выдачи', () => {
  const books: BookDto[] = [{ id: 'a', title: 'A', totalCopies: 1, availableCopies: 0 }];
  const s = summary(books, [loan('1', 'a', 'A', 'ACTIVE'), loan('2', 'a', 'A', 'OVERDUE'), loan('3', 'a', 'A', 'RETURNED')]);
  assert.deepEqual(s, { totalBooks: 1, totalLoans: 3, activeLoans: 1, overdueLoans: 1 });
});
