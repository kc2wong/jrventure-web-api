import cookie from '@fastify/cookie';
import cors from '@fastify/cors';
import {
  trace,
  context,
  propagation,
  ROOT_CONTEXT,
  SpanKind,
} from '@opentelemetry/api';
import Fastify from 'fastify';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

import { findActivity } from '@controller/activity/find-activity.ts';
import { getActivityById } from '@controller/activity/get-activity-by-id.ts';
import { findLetter } from '@controller/letter/find-letter.ts';
import { getLetterById } from '@controller/letter/get-letter-by-id.ts';
import { updateLetter } from '@controller/letter/update-letter.ts';
import { distributeNotice } from '@controller/notice/distribute-notice.ts';
import { findNotice } from '@controller/notice/find-notice.ts';
import { getNoticeById } from '@controller/notice/get-notice-by-id.ts';
import { recallNotice } from '@controller/notice/recall-notice.ts';
import { createActivityParticipation } from '@controller/participation/create-activity-participation.ts';
import { deleteParticipationById } from '@controller/participation/delete-participation-by-id.ts';
import { findParticipation } from '@controller/participation/find-participation.ts';
import { getParticipationById } from '@controller/participation/get-participation-by-id.ts';
import { updateParticipationById } from '@controller/participation/update-participation-by-id.ts';
import { findClass } from '@controller/student/find-class.ts';
import { findStudent } from '@controller/student/find-student.ts';
import { getClassById } from '@controller/student/get-class-by-id.ts';
import { authenticateUser } from '@controller/user-authentication/authenticate-user.ts';
import { createUser } from '@controller/user-maintenance/create-user.ts';
import { findUser } from '@controller/user-maintenance/find-user.ts';
import { getUserById } from '@controller/user-maintenance/get-user-by-id.ts';
import { updateUserById } from '@controller/user-maintenance/update-user-by-id.ts';
import { jwtService } from '@service/jwt-service.ts';
import type { ApiResult } from '@type/api-result.ts';
import { logger } from '@util/logger.ts';
import { backendTokenStorage } from '@util/request-context.ts';

const tracer = trace.getTracer('jrventure-web-api');

const PUBLIC_ROUTES: { method: string; url: string }[] = [
  { method: 'POST', url: '/v1/credential-authentications' },
  { method: 'POST', url: '/v1/google-authentications' },
];

const handle =
  (
    controller: (
      req: FastifyRequest<any>,
      reply: FastifyReply,
    ) => Promise<ApiResult<unknown>>,
  ) =>
  async (req: FastifyRequest<any>, reply: FastifyReply): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const result = await controller(req, reply);
    if (result.status === 204) {
      reply.status(204).send();
    } else if (result.error !== undefined) {
      reply.status(result.status).send(result.error);
    } else {
      reply.status(result.status).send(result.data);
    }
  };

export const buildApp = async (): Promise<FastifyInstance> => {
  const fastify = Fastify({ logger: false });
  // @ts-ignore - Manually injecting the logger instance
  fastify.log = logger;

  fastify.addHook('onRequest', (request, _reply, done) => {
    logger.info(`Incoming request: ${request.method} ${request.url}`);
    const parentCtx = propagation.extract(ROOT_CONTEXT, request.headers);
    const span = tracer.startSpan(
      `${request.method} ${request.url}`,
      { kind: SpanKind.SERVER },
      parentCtx,
    );
    request.raw.on('close', () => span.end());
    context.with(trace.setSpan(parentCtx, span), done);
  });

  await fastify.register(cors, { origin: '*' });
  await fastify.register(cookie);

  fastify.addHook('preHandler', (request, reply, done) => {
    const isPublic = PUBLIC_ROUTES.some(
      (r) => r.method === request.method && request.url.split('?')[0] === r.url,
    );
    if (isPublic) {
      done();
      return;
    }

    const token = request.cookies?.accessToken;
    if (!token) {
      reply.status(401).send({ code: 'UNAUTHORIZED', message: 'Missing access token' });
      done();
      return;
    }

    try {
      jwtService.verify(token);
    } catch {
      reply.status(401).send({ code: 'UNAUTHORIZED', message: 'Invalid or expired access token' });
      done();
      return;
    }

    const backendToken = jwtService.convert(token);
    backendTokenStorage.run(backendToken, done);
  });

  fastify.get('/', async (_request, _reply) => ({ hello: 'world' }));

  fastify.get('/v1/classes/:id', handle(getClassById));
  fastify.get('/v1/classes', handle(findClass));
  fastify.get('/v1/notices', handle(findNotice));
  fastify.get('/v1/notices/:id', handle(getNoticeById));
  fastify.get('/v1/activities', handle(findActivity));
  fastify.get('/v1/activities/:id', handle(getActivityById));
  fastify.get('/v1/letters', handle(findLetter));
  fastify.get('/v1/letters/:id', handle(getLetterById));
  fastify.patch('/v1/letters/:id', handle(updateLetter));
  fastify.post('/v1/notices/:id/distributions', handle(distributeNotice));
  fastify.post('/v1/notices/:id/recalls', handle(recallNotice));
  fastify.get('/v1/participations', handle(findParticipation));
  fastify.post('/v1/participations', handle(createActivityParticipation));
  fastify.get('/v1/participations/:id', handle(getParticipationById));
  fastify.put('/v1/participations/:id', handle(updateParticipationById));
  fastify.delete('/v1/participations/:id', handle(deleteParticipationById));

  fastify.get(
    '/v1/students',
    {
      schema: {
        querystring: {
          type: 'object',
          properties: {
            id: { type: 'array', items: { type: 'string' } },
            classId: { type: 'string' },
            name: { type: 'string' },
            skip: { type: 'integer', minimum: 0, default: 0 },
            limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
            sortBy: { type: 'string', enum: ['ID', 'CLASS_ID', 'NAME_EN'] },
            sortDirection: { type: 'string', enum: ['ASC', 'DESC'] },
          },
        },
      },
    },
    handle(findStudent),
  );

  fastify.get('/v1/users', handle(findUser));
  fastify.post('/v1/users', handle(createUser));
  fastify.get('/v1/users/:id', handle(getUserById));
  fastify.put('/v1/users/:id', handle(updateUserById));
  fastify.post('/v1/credential-authentications', handle(authenticateUser));

  return fastify;
};
