import './tracing.ts';
import 'dotenv/config';

import { buildApp } from './app.ts';

const start = async () => {
  const fastify = await buildApp();
  try {
    await fastify.listen({ port: parseInt(process.env['PORT'] ?? '8080'), host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
