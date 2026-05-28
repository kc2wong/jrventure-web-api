import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { FindClassQueryParams, FindClassResponse } from '@openapi/index.ts';
import { findClass as findBackendClass } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { logger } from '@util/logger.ts';
import { toApiError } from '@util/request.ts';

export const findClass = async (
  request: FastifyRequest<{ Querystring: z.infer<typeof FindClassQueryParams> }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindClassResponse>>> => {
  logger.info('findClass starts', request.query ?? {});

  const { grade, classNumber } = request.query || {};

  const result = await findBackendClass({ grade, classNumber });

  if (result.error) {
    const error = toApiError(request, result.error);
    logger.info('findClass backendApi error', { status: result.response?.status, error });
    return { status: result.response?.status ?? 500, error };
  }

  logger.debug('findClass backendApi result', { data: result.data });

  return { status: 200, data: result.data ?? [] };
};
