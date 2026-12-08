import { createApp } from './app';
import { connect } from './db';
import { BookRepository } from './models/bookRepository';

const PORT = Number(process.env.PORT ?? 4002);

async function main(): Promise<void> {
  const db = await connect(process.env.MONGO_URI ?? 'mongodb://localhost:27017', process.env.DB_NAME ?? 'catalog_db');
  const repo = new BookRepository(db);
  await repo.init();
  createApp(repo).listen(PORT, () => console.log(`catalog-service слушает порт ${PORT}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
