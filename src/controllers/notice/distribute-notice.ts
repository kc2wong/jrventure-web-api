import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toNotice } from '@mapper/notice-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { DistributeNoticeBody, DistributeNoticeResponse } from '@openapi/index.ts';
import { distributeNotice as distributeBackendNotice } from '@openapi-client/api.ts';
import type { Notice as BackendNotice } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const distributeNotice = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: z.infer<typeof DistributeNoticeBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof DistributeNoticeResponse>>> => {
  const { id } = request.params;
  const { version } = request.body;

  const result = await distributeBackendNotice(id, { version });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendNotice = result.data as BackendNotice;
  const userMap = await userId2SimpleUser([backendNotice.createdBy, backendNotice.updatedBy]);

  return { status: 200, data: toNotice(backendNotice, userMap) };
};
