import { GraphQLError } from 'graphql';
import { Viewer } from './auth';

// Адреса внутренних сервисов (в Kubernetes — DNS-имена Service)
export const urls = {
  user: process.env.USER_SERVICE_URL ?? 'http://localhost:4001',
  catalog: process.env.CATALOG_SERVICE_URL ?? 'http://localhost:4002',
  loan: process.env.LOAN_SERVICE_URL ?? 'http://localhost:4003',
  report: process.env.REPORT_SERVICE_URL ?? 'http://localhost:4004',
};

const codeByStatus: Record<number, string> = {
  400: 'BAD_USER_INPUT',
  401: 'UNAUTHENTICATED',
  403: 'FORBIDDEN',
  404: 'NOT_FOUND',
  409: 'CONFLICT',
};

// Универсальный вызов сервиса: прокидывает личность пользователя заголовками
// и превращает HTTP-ошибки сервисов в GraphQL-ошибки с понятным кодом
export async function call<T>(
  base: string,
  path: string,
  opts: { method?: string; body?: unknown; viewer?: Viewer | null } = {},
): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.viewer) {
    headers['X-User-Id'] = opts.viewer.id;
    headers['X-User-Role'] = opts.viewer.role;
  }
  let res: Response;
  try {
    res = await fetch(`${base}${path}`, {
      method: opts.method ?? 'GET',
      headers,
      body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
    });
  } catch {
    throw new GraphQLError('Сервис временно недоступен', { extensions: { code: 'SERVICE_UNAVAILABLE' } });
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) {
    throw new GraphQLError(data.error ?? 'Ошибка сервиса', {
      extensions: { code: codeByStatus[res.status] ?? 'INTERNAL_SERVER_ERROR' },
    });
  }
  return data as T;
}
