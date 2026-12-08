// Чистая бизнес-логика выдачи книг: без зависимостей, легко тестируется.

export const LOAN_DAYS = 14; // срок выдачи, дней
export const MAX_ACTIVE_LOANS = 5; // лимит активных выдач на читателя
export const FINE_PER_DAY = 10; // штраф, ₽ за день просрочки

export type LoanStatus = 'ACTIVE' | 'RETURNED' | 'OVERDUE';

const DAY_MS = 86_400_000;

// Срок возврата = дата выдачи + N дней
export function calcDueDate(borrowedAt: Date, days: number = LOAN_DAYS): Date {
  return new Date(borrowedAt.getTime() + days * DAY_MS);
}

// Число полных и начатых дней просрочки на момент `at`
export function overdueDays(dueAt: Date, at: Date): number {
  const diff = at.getTime() - dueAt.getTime();
  return diff <= 0 ? 0 : Math.ceil(diff / DAY_MS);
}

// Штраф за просрочку при возврате
export function calcFine(dueAt: Date, returnedAt: Date, perDay: number = FINE_PER_DAY): number {
  return overdueDays(dueAt, returnedAt) * perDay;
}

// Статус вычисляется на лету: OVERDUE не хранится в БД
export function resolveStatus(loan: { dueAt: Date; returnedAt: Date | null }, now: Date): LoanStatus {
  if (loan.returnedAt) return 'RETURNED';
  return now.getTime() > loan.dueAt.getTime() ? 'OVERDUE' : 'ACTIVE';
}

// Проверка лимита активных выдач
export function canBorrow(activeCount: number, limit: number = MAX_ACTIVE_LOANS): { ok: boolean; reason?: string } {
  if (activeCount >= limit) return { ok: false, reason: `Превышен лимит активных выдач (${limit})` };
  return { ok: true };
}
