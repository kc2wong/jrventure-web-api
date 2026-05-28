import type { FastifyRequest } from 'fastify';

import type { ApiError } from '@type/api-result.ts';

export const generateErrorId = (request: FastifyRequest) => {
  return `${request.id}-${Date.now()}`;
};

export const toApiError = (request: FastifyRequest, backendError: unknown): ApiError => {
  const e = backendError as { code?: string; message?: string; parameter?: string[] };
  return {
    id: generateErrorId(request),
    code: e?.code ?? 'INTERNAL_ERROR',
    message: e?.message ?? 'Unexpected error',
    ...(e?.parameter ? { parameter: e.parameter } : {}),
  };
};
