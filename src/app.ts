import Fastify, { type FastifyInstance } from 'fastify';

/** Asking for the time at one fixed instant makes daylight-saving behavior testable. */
export function buildApp(now = () => new Date()): FastifyInstance {
  const app = Fastify({ logger: true });
  app.get('/health', async () => ({ status: 'ok' }));
  app.get('/', async (_request, reply) => reply.redirect('/time?zone=Asia/Jerusalem'));
  app.get<{ Querystring: { zone?: string } }>('/time', async (request, reply) => {
    const zone = request.query.zone ?? 'UTC';
    if (typeof zone !== 'string' || zone.length > 100) {
      return reply.code(400).send({ error: 'Supply one IANA time zone.' });
    }
    try {
      const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: zone,
        dateStyle: 'full',
        timeStyle: 'long',
      });
      const instant = now();
      return {
        zone: formatter.resolvedOptions().timeZone,
        utc: instant.toISOString(),
        local: formatter.format(instant),
      };
    } catch (error) {
      if (error instanceof RangeError) {
        return reply.code(400).send({ error: 'Unknown time zone. Try Europe/London.' });
      }
      throw error;
    }
  });
  return app;
}
