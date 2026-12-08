import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcDueDate, calcFine, canBorrow, overdueDays, resolveStatus } from '../src/domain';

const DAY = 86_400_000;
const t0 = new Date('2026-01-01T10:00:00Z');

test('срок возврата — через 14 дней после выдачи', () => {
  assert.equal(calcDueDate(t0).getTime(), t0.getTime() + 14 * DAY);
});

test('штраф равен 0, если книга возвращена вовремя (в том числе ровно в срок)', () => {
  const due = calcDueDate(t0);
  assert.equal(calcFine(due, new Date(due.getTime() - DAY)), 0);
  assert.equal(calcFine(due, due), 0);
});

test('штраф = 10 ₽ за каждый день просрочки', () => {
  const due = calcDueDate(t0);
  assert.equal(calcFine(due, new Date(due.getTime() + 3 * DAY)), 30);
});

test('начатый день просрочки считается как полный', () => {
  const due = calcDueDate(t0);
  assert.equal(overdueDays(due, new Date(due.getTime() + 2.5 * DAY)), 3);
  assert.equal(calcFine(due, new Date(due.getTime() + 1000)), 10);
});

test('статус: ACTIVE до срока, OVERDUE после срока', () => {
  const loan = { dueAt: calcDueDate(t0), returnedAt: null };
  assert.equal(resolveStatus(loan, new Date(t0.getTime() + DAY)), 'ACTIVE');
  assert.equal(resolveStatus(loan, new Date(loan.dueAt.getTime() + 1)), 'OVERDUE');
});

test('статус RETURNED имеет приоритет, даже если возврат был с опозданием', () => {
  const dueAt = calcDueDate(t0);
  const loan = { dueAt, returnedAt: new Date(dueAt.getTime() + 5 * DAY) };
  assert.equal(resolveStatus(loan, new Date(dueAt.getTime() + 10 * DAY)), 'RETURNED');
});

test('лимит активных выдач: 4 — можно, 5 — нельзя', () => {
  assert.equal(canBorrow(4).ok, true);
  const r = canBorrow(5);
  assert.equal(r.ok, false);
  assert.match(r.reason ?? '', /лимит/i);
});
