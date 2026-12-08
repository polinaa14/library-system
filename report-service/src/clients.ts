import { HttpError } from './http';

export interface LoanDto {
  id: string;
  userId: string;
  bookId: string;
  bookTitle: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  status: 'ACTIVE' | 'RETURNED' | 'OVERDUE';
  fine: number;
}

export interface BookDto {
  id: string;
  title: string;
  totalCopies: number;
  availableCopies: number;
}

// Чтение данных соседних сервисов по HTTP (у report-service нет собственной БД)
async function getJson<T>(url: string, what: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    throw new HttpError(502, `${what} недоступен`);
  }
  if (!res.ok) throw new HttpError(502, `Ошибка сервиса: ${what}`);
  return (await res.json()) as T;
}

export class LoanClient {
  constructor(private baseUrl: string) {}
  list(status?: string): Promise<LoanDto[]> {
    const q = status ? `?status=${encodeURIComponent(status)}` : '';
    return getJson<LoanDto[]>(`${this.baseUrl}/loans${q}`, 'loan-service');
  }
}

export class CatalogClient {
  constructor(private baseUrl: string) {}
  list(): Promise<BookDto[]> {
    return getJson<BookDto[]>(`${this.baseUrl}/books`, 'catalog-service');
  }
}
