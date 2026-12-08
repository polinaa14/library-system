import { BookDoc } from '../models/bookRepository';

// Представление (V): DTO книги
export interface BookDto {
  id: string;
  title: string;
  authors: string[];
  isbn: string;
  year: number | null;
  genre: string;
  description: string;
  totalCopies: number;
  availableCopies: number;
}

export function toBookDto(b: BookDoc): BookDto {
  return {
    id: b._id!.toHexString(),
    title: b.title,
    authors: b.authors,
    isbn: b.isbn,
    year: b.year,
    genre: b.genre,
    description: b.description,
    totalCopies: b.totalCopies,
    availableCopies: b.availableCopies,
  };
}
