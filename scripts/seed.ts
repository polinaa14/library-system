// Наполнение БД тестовыми данными (идемпотентно: повторный запуск ничего не дублирует)
import bcrypt from 'bcryptjs';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGO_URI ?? 'mongodb://localhost:27017';

const users = [
  { email: 'librarian@library.local', password: 'Admin123!', fullName: 'Библиотекарь Тестовый', role: 'LIBRARIAN' },
  { email: 'reader@library.local', password: 'Reader123!', fullName: 'Читатель Тестовый', role: 'READER' },
];

const books = [
  ['Война и мир', ['Лев Толстой'], '9785170000011', 1869, 'Роман', 3],
  ['Преступление и наказание', ['Фёдор Достоевский'], '9785170000028', 1866, 'Роман', 2],
  ['Мастер и Маргарита', ['Михаил Булгаков'], '9785170000035', 1967, 'Роман', 4],
  ['Чистый код', ['Роберт Мартин'], '9785170000042', 2008, 'Программирование', 2],
  ['Шаблоны проектирования', ['Эрих Гамма', 'Ричард Хелм', 'Ральф Джонсон', 'Джон Влиссидес'], '9785170000059', 1994, 'Программирование', 2],
  ['Предметно-ориентированное проектирование', ['Эрик Эванс'], '9785170000066', 2003, 'Программирование', 1],
  ['Создание микросервисов', ['Сэм Ньюмен'], '9785170000073', 2015, 'Программирование', 2],
  ['Евгений Онегин', ['Александр Пушкин'], '9785170000080', 1833, 'Поэзия', 5],
  ['1984', ['Джордж Оруэлл'], '9785170000097', 1949, 'Антиутопия', 3],
  ['Маленький принц', ['Антуан де Сент-Экзюпери'], '9785170000103', 1943, 'Повесть', 4],
] as const;

async function main(): Promise<void> {
  const client = await new MongoClient(uri).connect();
  const usersCol = client.db('users_db').collection('users');
  await usersCol.createIndex({ email: 1 }, { unique: true });
  for (const u of users) {
    await usersCol.updateOne(
      { email: u.email },
      { $setOnInsert: { email: u.email, passwordHash: await bcrypt.hash(u.password, 10), fullName: u.fullName, role: u.role, createdAt: new Date() } },
      { upsert: true },
    );
  }
  const booksCol = client.db('catalog_db').collection('books');
  for (const [title, authors, isbn, year, genre, copies] of books) {
    await booksCol.updateOne(
      { isbn },
      { $setOnInsert: { title, authors, isbn, year, genre, description: '', totalCopies: copies, availableCopies: copies } },
      { upsert: true },
    );
  }
  console.log(`Готово: пользователей ${users.length}, книг ${books.length}`);
  await client.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
