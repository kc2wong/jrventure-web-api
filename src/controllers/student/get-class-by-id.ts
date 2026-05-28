import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { GetClassByIdResponse } from '@openapi/index.ts';
import { findClass as findBackendClass } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { generateErrorId, toApiError } from '@util/request.ts';

export const getClassById = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetClassByIdResponse>>> => {
  const { id } = request.params;
  const grade = parseInt(id.substring(0, 2), 10);
  const classNumber = id.substring(2);

  const result = await findBackendClass({ grade, classNumber });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const foundClass = result.data?.find((c) => c.id === id);
  if (!foundClass) {
    return {
      status: 404,
      error: {
        id: generateErrorId(request),
        code: 'NOT_FOUND',
        parameter: ['Class', 'id', id],
        message: `[Class] with [id] = [${id}] is not found`,
      },
    };
  }

  return { status: 200, data: foundClass };
};
