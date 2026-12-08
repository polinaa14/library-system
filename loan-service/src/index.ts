import { CatalogClient } from './clients/catalogClient';
import { createApp } from './app';
import { connect } from './db';
import { EventRepository } from './models/eventRepository';
import { LoanRepository } from './models/loanRepository';

const PORT = Number(process.env.PORT ?? 4003);

async function main(): Promise<void> {
  const db = await connect(process.env.MONGO_URI ?? 'mongodb://localhost:27017', process.env.DB_NAME ?? 'loans_db');
  const loans = new LoanRepository(db);
  const events = new EventRepository(db);
  await loans.init();
  const catalog = new CatalogClient(process.env.CATALOG_SERVICE_URL ?? 'http://localhost:4002');
  createApp({ loans, events, catalog }).listen(PORT, () => console.log(`loan-service слушает порт ${PORT}`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
