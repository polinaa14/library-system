import { GraphQLError } from 'graphql';
import jwt from 'jsonwebtoken';

export type Role = 'READER' | 'LIBRARIAN';

export interface Viewer {
  id: string;
  role: Role;
}

export interface Context {
  viewer: Viewer | null;
}

// Проверка JWT в gateway: единая точка аутентификации для всех сервисов
export function viewerFromHeader(header: string | undefined, secret: string): Viewer | null {
  if (!header?.startsWith('Bearer ')) return null;
  try {
    const p = jwt.verify(header.slice(7), secret, { algorithms: ['HS256'] }) as jwt.JwtPayload;
    if (!p.sub || (p.role !== 'READER' && p.role !== 'LIBRARIAN')) return null;
    return { id: p.sub, role: p.role };
  } catch {
    return null;
  }
}

export function requireUser(ctx: Context): Viewer {
  if (!ctx.viewer) throw new GraphQLError('Требуется авторизация', { extensions: { code: 'UNAUTHENTICATED' } });
  return ctx.viewer;
}

// Авторизация по ролям (RBAC)
export function requireLibrarian(ctx: Context): Viewer {
  const v = requireUser(ctx);
  if (v.role !== 'LIBRARIAN') throw new GraphQLError('Недостаточно прав', { extensions: { code: 'FORBIDDEN' } });
  return v;
}
