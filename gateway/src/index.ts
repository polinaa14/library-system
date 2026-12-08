import { ApolloServer } from '@apollo/server';
import { ApolloServerPluginLandingPageLocalDefault } from '@apollo/server/plugin/landingPage/default';
import { expressMiddleware } from '@apollo/server/express4';
import cors from 'cors';
import express from 'express';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Context, viewerFromHeader } from './auth';
import { resolvers } from './resolvers';

const PORT = Number(process.env.PORT ?? 4000);
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me';

async function main(): Promise<void> {
  const typeDefs = readFileSync(join(__dirname, 'schema.graphql'), 'utf8');
  const server = new ApolloServer<Context>({
    typeDefs,
    resolvers,
    introspection: true, // учебный проект: схема доступна песочнице
    plugins: [ApolloServerPluginLandingPageLocalDefault({ embed: true })], // песочница Apollo на /graphql
  });
  await server.start();

  const app = express();
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'gateway' }));
  app.use(express.static(join(__dirname, '..', 'public'))); // веб-клиент (View)
  app.use(
    '/graphql',
    cors(),
    express.json(),
    expressMiddleware(server, {
      context: async ({ req }) => ({ viewer: viewerFromHeader(req.headers.authorization, JWT_SECRET) }),
    }),
  );
  app.listen(PORT, () => console.log(`gateway: http://localhost:${PORT}  (GraphQL: /graphql)`));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
