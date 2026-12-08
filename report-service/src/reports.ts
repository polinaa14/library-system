import { BookDto, LoanDto } from './clients';

export interface PopularBook {
  bookId: string;
  title: string;
  loansCount: number;
}

export interface Summary {
  totalBooks: number;
  totalLoans: number;
  activeLoans: number;
  overdueLoans: number;
}

// Чистые функции построения отчётов (без ввода-вывода, легко тестировать)
export function popularBooks(loans: LoanDto[], limit: number): PopularBook[] {
  const map = new Map<string, PopularBook>();
  for (const l of loans) {
    const item = map.get(l.bookId) ?? { bookId: l.bookId, title: l.bookTitle, loansCount: 0 };
    item.loansCount += 1;
    map.set(l.bookId, item);
  }
  return [...map.values()]
    .sort((a, b) => b.loansCount - a.loansCount || a.title.localeCompare(b.title))
    .slice(0, limit);
}

export function summary(books: BookDto[], loans: LoanDto[]): Summary {
  return {
    totalBooks: books.length,
    totalLoans: loans.length,
    activeLoans: loans.filter((l) => l.status === 'ACTIVE').length,
    overdueLoans: loans.filter((l) => l.status === 'OVERDUE').length,
  };
}
