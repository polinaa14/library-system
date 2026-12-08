import { Collection, Db, Filter, ObjectId } from 'mongodb';

export interface BookInput {
  title: string;
  authors: string[];
  isbn: string;
  year: number | null;
  genre: string;
  description: string;
  totalCopies: number;
}

export interface BookDoc extends BookInput {
  _id?: ObjectId;
  availableCopies: number;
}

const escapeRegex = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Модель (M): коллекция books
export class BookRepository {
  private col: Collection<BookDoc>;

  constructor(db: Db) {
    this.col = db.collection<BookDoc>('books');
  }

  async init(): Promise<void> {
    await this.col.createIndex({ title: 1 });
    await this.col.createIndex({ genre: 1 });
  }

  list(query?: string, genre?: string): Promise<BookDoc[]> {
    const filter: Filter<BookDoc> = {};
    if (query) {
      const rx = new RegExp(escapeRegex(query), 'i');
      filter.$or = [{ title: rx }, { authors: rx }];
    }
    if (genre) filter.genre = genre;
    return this.col.find(filter).sort({ title: 1 }).toArray();
  }

  async get(id: string): Promise<BookDoc | null> {
    if (!ObjectId.isValid(id)) return null;
    return this.col.findOne({ _id: new ObjectId(id) });
  }

  async create(input: BookInput): Promise<BookDoc> {
    const doc: BookDoc = { ...input, availableCopies: input.totalCopies };
    const r = await this.col.insertOne({ ...doc });
    return { ...doc, _id: r.insertedId };
  }

  // При изменении числа экземпляров корректируем и доступные
  async update(id: string, input: BookInput): Promise<BookDoc | null> {
    const cur = await this.get(id);
    if (!cur) return null;
    const available = Math.max(0, cur.availableCopies + (input.totalCopies - cur.totalCopies));
    return this.col.findOneAndUpdate(
      { _id: cur._id },
      { $set: { ...input, availableCopies: available } },
      { returnDocument: 'after' },
    );
  }

  async remove(id: string): Promise<boolean> {
    if (!ObjectId.isValid(id)) return false;
    const r = await this.col.deleteOne({ _id: new ObjectId(id) });
    return r.deletedCount === 1;
  }

  // Атомарное резервирование: уменьшаем счётчик, только если он > 0
  async reserve(id: string): Promise<BookDoc | null> {
    if (!ObjectId.isValid(id)) return null;
    return this.col.findOneAndUpdate(
      { _id: new ObjectId(id), availableCopies: { $gt: 0 } },
      { $inc: { availableCopies: -1 } },
      { returnDocument: 'after' },
    );
  }

  // Возврат экземпляра; не даём превысить общее число экземпляров
  async release(id: string): Promise<BookDoc | null> {
    if (!ObjectId.isValid(id)) return null;
    return this.col.findOneAndUpdate(
      { _id: new ObjectId(id), $expr: { $lt: ['$availableCopies', '$totalCopies'] } },
      { $inc: { availableCopies: 1 } },
      { returnDocument: 'after' },
    );
  }
}
