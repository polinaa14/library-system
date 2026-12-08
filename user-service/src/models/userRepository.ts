import { Collection, Db, ObjectId } from 'mongodb';

export type Role = 'READER' | 'LIBRARIAN';

export interface UserDoc {
  _id?: ObjectId;
  email: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  createdAt: Date;
}

// Модель (M): доступ к коллекции users
export class UserRepository {
  private col: Collection<UserDoc>;

  constructor(db: Db) {
    this.col = db.collection<UserDoc>('users');
  }

  async init(): Promise<void> {
    await this.col.createIndex({ email: 1 }, { unique: true });
  }

  async create(u: Omit<UserDoc, '_id'>): Promise<UserDoc> {
    const r = await this.col.insertOne({ ...u });
    return { ...u, _id: r.insertedId };
  }

  findByEmail(email: string): Promise<UserDoc | null> {
    return this.col.findOne({ email });
  }

  async findById(id: string): Promise<UserDoc | null> {
    if (!ObjectId.isValid(id)) return null;
    return this.col.findOne({ _id: new ObjectId(id) });
  }

  list(): Promise<UserDoc[]> {
    return this.col.find().sort({ createdAt: 1 }).toArray();
  }
}
