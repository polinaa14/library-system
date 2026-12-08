import { LoanStatus } from '../domain';
import { Deps } from '../deps';
import { LoanDoc } from '../models/loanRepository';

// Запрос (CQRS): список выдач с фильтрами
export function listLoans(
  deps: Deps,
  params: { userId?: string; status?: LoanStatus },
  now: Date = new Date(),
): Promise<LoanDoc[]> {
  return deps.loans.find(params, now);
}
