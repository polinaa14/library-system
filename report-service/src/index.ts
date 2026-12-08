import { createApp } from './app';
import { CatalogClient, LoanClient } from './clients';

const PORT = Number(process.env.PORT ?? 4004);
const loans = new LoanClient(process.env.LOAN_SERVICE_URL ?? 'http://localhost:4003');
const catalog = new CatalogClient(process.env.CATALOG_SERVICE_URL ?? 'http://localhost:4002');

createApp(loans, catalog).listen(PORT, () => console.log(`report-service слушает порт ${PORT}`));
