import { HttpError, wrap } from '../http';
import { BookInput, BookRepository } from '../models/bookRepository';
import { toBookDto } from '../views/bookView';

// Валидация тела запроса
function parseInput(body: any): BookInput {
  const b = body ?? {};
  if (typeof b.title !== 'string' || !b.title.trim()) throw new HttpError(400, 'Укажите название книги');
  if (!Array.isArray(b.authors) || b.authors.length === 0 || !b.authors.every((a: unknown) => typeof a === 'string' && a.trim()))
    throw new HttpError(400, 'Укажите авторов (непустой массив строк)');
  if (!Number.isInteger(b.totalCopies) || b.totalCopies < 0)
    throw new HttpError(400, 'totalCopies должно быть целым числом >= 0');
  if (b.year != null && !Number.isInteger(b.year)) throw new HttpError(400, 'year должно быть целым числом');
  return {
    title: b.title.trim(),
    authors: b.authors.map((a: string) => a.trim()),
    isbn: typeof b.isbn === 'string' ? b.isbn.trim() : '',
    year: b.year ?? null,
    genre: typeof b.genre === 'string' ? b.genre.trim() : '',
    description: typeof b.description === 'string' ? b.description : '',
    totalCopies: b.totalCopies,
  };
}

export function bookController(repo: BookRepository) {
  return {
    list: wrap(async (req, res) => {
      const query = typeof req.query.query === 'string' ? req.query.query : undefined;
      const genre = typeof req.query.genre === 'string' ? req.query.genre : undefined;
      res.json((await repo.list(query, genre)).map(toBookDto));
    }),
    get: wrap(async (req, res) => {
      const book = await repo.get(req.params.id);
      if (!book) throw new HttpError(404, 'Книга не найдена');
      res.json(toBookDto(book));
    }),
    create: wrap(async (req, res) => {
      res.status(201).json(toBookDto(await repo.create(parseInput(req.body))));
    }),
    update: wrap(async (req, res) => {
      const book = await repo.update(req.params.id, parseInput(req.body));
      if (!book) throw new HttpError(404, 'Книга не найдена');
      res.json(toBookDto(book));
    }),
    remove: wrap(async (req, res) => {
      if (!(await repo.remove(req.params.id))) throw new HttpError(404, 'Книга не найдена');
      res.status(204).end();
    }),
    reserve: wrap(async (req, res) => {
      const book = await repo.reserve(req.params.id);
      if (!book) {
        // Различаем «нет книги» и «нет свободных экземпляров»
        throw (await repo.get(req.params.id))
          ? new HttpError(409, 'Нет свободных экземпляров')
          : new HttpError(404, 'Книга не найдена');
      }
      res.json(toBookDto(book));
    }),
    release: wrap(async (req, res) => {
      const book = await repo.release(req.params.id);
      if (!book) {
        const cur = await repo.get(req.params.id);
        if (!cur) throw new HttpError(404, 'Книга не найдена');
        res.json(toBookDto(cur)); // все экземпляры уже на месте — идемпотентно
        return;
      }
      res.json(toBookDto(book));
    }),
  };
}
