import { Collection, Db } from 'mongodb';

export type LoanEventType = 'LoanCreated' | 'LoanReturned';

export interface LoanEvent {
  type: LoanEventType;
  loanId: string;
  userId: string;
  bookId: string;
  at: Date;
  payload?: Record<string, unknown>;
}

// Журнал событий выдач (loan_events): append-only, основа для отчётов и аудита
export class EventRepository {
  private col: Collection<LoanEvent>;

  constructor(db: Db) {
    this.col = db.collection<LoanEvent>('loan_events');
  }

  async append(e: LoanEvent): Promise<void> {
    await this.col.insertOne({ ...e });
  }
}
