import { CatalogClient } from './clients/catalogClient';
import { EventRepository } from './models/eventRepository';
import { LoanRepository } from './models/loanRepository';

// Зависимости команд, запросов и контроллеров (простая ручная инъекция)
export interface Deps {
  loans: LoanRepository;
  events: EventRepository;
  catalog: CatalogClient;
}
