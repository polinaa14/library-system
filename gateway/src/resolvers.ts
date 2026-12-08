import { Context, requireLibrarian, requireUser } from './auth';
import { call, urls } from './services';

type Args<T> = T & Record<string, unknown>;

export const resolvers = {
  Query: {
    books: (_: unknown, a: Args<{ query?: string; genre?: string }>) => {
      const p = new URLSearchParams();
      if (a.query) p.set('query', a.query);
      if (a.genre) p.set('genre', a.genre);
      return call(urls.catalog, `/books?${p}`);
    },
    book: (_: unknown, a: { id: string }) => call(urls.catalog, `/books/${a.id}`).catch(() => null),
    me: (_: unknown, __: unknown, ctx: Context) =>
      ctx.viewer ? call(urls.user, `/users/${ctx.viewer.id}`) : null,
    myLoans: (_: unknown, __: unknown, ctx: Context) => {
      const v = requireUser(ctx);
      return call(urls.loan, `/loans?userId=${v.id}`, { viewer: v });
    },
    loans: (_: unknown, a: { status?: string }, ctx: Context) => {
      const v = requireLibrarian(ctx);
      return call(urls.loan, `/loans${a.status ? `?status=${a.status}` : ''}`, { viewer: v });
    },
    popularBooks: (_: unknown, a: { limit?: number }, ctx: Context) => {
      requireLibrarian(ctx);
      return call(urls.report, `/reports/popular-books?limit=${a.limit ?? 5}`);
    },
    overdueLoans: (_: unknown, __: unknown, ctx: Context) => {
      requireLibrarian(ctx);
      return call(urls.report, '/reports/overdue');
    },
    summary: (_: unknown, __: unknown, ctx: Context) => {
      requireLibrarian(ctx);
      return call(urls.report, '/reports/summary');
    },
  },

  Mutation: {
    register: (_: unknown, a: { input: unknown }) =>
      call(urls.user, '/auth/register', { method: 'POST', body: a.input }),
    login: (_: unknown, a: { email: string; password: string }) =>
      call(urls.user, '/auth/login', { method: 'POST', body: a }),
    addBook: (_: unknown, a: { input: unknown }, ctx: Context) => {
      const v = requireLibrarian(ctx);
      return call(urls.catalog, '/books', { method: 'POST', body: a.input, viewer: v });
    },
    updateBook: (_: unknown, a: { id: string; input: unknown }, ctx: Context) => {
      const v = requireLibrarian(ctx);
      return call(urls.catalog, `/books/${a.id}`, { method: 'PUT', body: a.input, viewer: v });
    },
    removeBook: async (_: unknown, a: { id: string }, ctx: Context) => {
      const v = requireLibrarian(ctx);
      await call(urls.catalog, `/books/${a.id}`, { method: 'DELETE', viewer: v });
      return true;
    },
    borrowBook: (_: unknown, a: { bookId: string }, ctx: Context) => {
      const v = requireUser(ctx);
      return call(urls.loan, '/loans', { method: 'POST', body: { userId: v.id, bookId: a.bookId }, viewer: v });
    },
    returnBook: (_: unknown, a: { loanId: string }, ctx: Context) => {
      const v = requireUser(ctx);
      return call(urls.loan, `/loans/${a.loanId}/return`, { method: 'POST', viewer: v });
    },
  },
};
