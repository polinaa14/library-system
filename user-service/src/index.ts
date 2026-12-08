import { createApp } from './app';
import { connect } from './db';
import { UserRepository } from './models/userRepository';

const PORT = Number(process.env.PORT ?? 4001);

async function main(): Promise<void> {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('Переменная JWT_SECRET не задана');
  const db = await connect(process.env.MONGO_URI ?? 'mongodb://localhost:27017', process.env.DB_NAME ?? 'users_db');
  const repo = new UserRepository(db);
  await repo.init();
  createApp(repo, secret).listen(PORT, () => console.log(`user-service слушает порт ${PORT}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
