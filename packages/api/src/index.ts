import Fastify from 'fastify';
import { handleAiExamHttpRequest } from './ai-exam/aiExamHandler';

const fastify = Fastify({
  logger: true
});

fastify.addHook('onRequest', async (request, reply) => {
  if (request.url.startsWith('/api/ai-exam')) {
    const handled = await handleAiExamHttpRequest(request.raw, reply.raw);
    if (handled) {
      reply.sent = true;
    }
  }
});

fastify.get('/', async function handler(request, reply) {
  return { hello: 'world' };
});

const start = async () => {
  try {
    await fastify.listen({ port: 3000 });
    console.log('API Server running at http://localhost:3000');
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
