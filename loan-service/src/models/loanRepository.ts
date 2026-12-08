import { Collection, Db, Filter, ObjectId } from 'mongodb';
import { LoanStatus } from '../domain';

export interface LoanDoc {
  _id?: ObjectId;
  userId: string;
  bookId: string;
  bookTitle: string;
  borrowedAt: Date;
  dueAt: Date;
  returnedAt: Date | null;
  status: 'ACTIVE' | 'RETURNED'; // OVERDUE вычисляется, в БД не хранится
  fine: number;
}

// Модель (M): коллекция loans
export class LoanRepository {
  private col: Collection<LoanDoc>;

  constructor(db: Db) {
    this.col = db.collection<LoanDoc>('loans');
  }

  async init(): Promise<void> {
    await this.col.createIndex({ userId: 1, returnedAt: 1 });
    await this.col.createIndex({ bookId: 1 });
  }

  async insert(doc: Omit<LoanDoc, '_id'>): Promise<LoanDoc> {
    const r = await this.col.insertOne({ ...doc });
    return { ...doc, _id: r.insertedId };
  }

  async findById(id: string): Promise<LoanDoc | null> {
    if (!ObjectId.isValid(id)) return null;
    return this.col.findOne({ _id: new ObjectId(id) });
  }

  countActive(userId: string): Promise<number> {
    return this.col.countDocuments({ userId, returnedAt: null });
  }

  async hasActive(userId: string, bookId: string): Promise<boolean> {
    return (await this.col.countDocuments({ userId, bookId, returnedAt: null })) > 0;
  }

  // Условное обновление защищает от двойного возврата
  markReturned(id: ObjectId, returnedAt: Date, fine: number): Promise<LoanDoc | null> {
    return this.col.findOneAndUpdate(
      { _id: id, returnedAt: null },
      { $set: { returnedAt, fine, status: 'RETURNED' } },
      { returnDocument: 'after' },
    );
  }

  // Откат возврата (компенсация, если каталог не принял экземпляр)
  async revertReturn(id: ObjectId): Promise<void> {
    await this.col.updateOne({ _id: id }, { $set: { returnedAt: null, fine: 0, status: 'ACTIVE' } });
  }

  async remove(id: ObjectId): Promise<void> {
    await this.col.deleteOne({ _id: id });
  }

  find(params: { userId?: string; status?: LoanStatus }, now: Date): Promise<LoanDoc[]> {
    const f: Filter<LoanDoc> = {};
    if (params.userId) f.userId = params.userId;
    if (params.status === 'RETURNED') f.returnedAt = { $ne: null };
    else if (params.status === 'ACTIVE') {
      f.returnedAt = null;
      f.dueAt = { $gte: now };
    } else if (params.status === 'OVERDUE') {
      f.returnedAt = null;
      f.dueAt = { $lt: now };
    }
    return this.col.find(f).sort({ borrowedAt: -1 }).toArray();
  }
}
