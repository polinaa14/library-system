import { HttpError } from '../http';

export interface ReservedBook {
  id: string;
  title: string;
}

// HTTP-клиент каталога (синхронное взаимодействие сервисов)
export class CatalogClient {
  constructor(private baseUrl: string) {}

  private async post(path: string): Promise<Response> {
    try {
      return await fetch(`${this.baseUrl}${path}`, { method: 'POST' });
    } catch {
      throw new HttpError(502, 'Каталог недоступен');
    }
  }

  // Резервирует один экземпляр; 404/409 пробрасываются как есть
  async reserve(bookId: string): Promise<ReservedBook> {
    const res = await this.post(`/books/${encodeURIComponent(bookId)}/reserve`);
    if (res.status === 404) throw new HttpError(404, 'Книга не найдена');
    if (res.status === 409) throw new HttpError(409, 'Нет свободных экземпляров');
    if (!res.ok) throw new HttpError(502, 'Ошибка каталога при резервировании');
    return (await res.json()) as ReservedBook;
  }

  // Возвращает экземпляр в каталог (также используется как компенсация)
  async release(bookId: string): Promise<void> {
    const res = await this.post(`/books/${encodeURIComponent(bookId)}/release`);
    if (!res.ok && res.status !== 404) throw new HttpError(502, 'Ошибка каталога при возврате экземпляра');
  }
}
