import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { DeleteParticipationByIdBody } from '@openapi/index.ts';
import { deleteParticipationById as deleteBackendParticipationById } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const deleteParticipationById = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: z.infer<typeof DeleteParticipationByIdBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<never>> => {
  const { id } = request.params;
  const { version } = request.body;

  const result = await deleteBackendParticipationById(id, { version });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  return { status: 204 };
};
