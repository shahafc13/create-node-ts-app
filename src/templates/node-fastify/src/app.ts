import Fastify, { type FastifyInstance } from 'fastify';

/** Builds the app for both the listener and in-process route tests. */
export function buildApp(): FastifyInstance {
  const app = Fastify({ logger: true });
  app.get('/health', async () => ({ status: 'ok' }));
  return app;
}
