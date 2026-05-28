import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toNotice } from '@mapper/notice-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { GetNoticeByIdResponse } from '@openapi/index.ts';
import { getNoticeById as getBackendNoticeById } from '@openapi-client/api.ts';
import type { Notice as BackendNotice } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const getNoticeById = async (
  request: FastifyRequest<{
    Params: { id: string };
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetNoticeByIdResponse>>> => {
  const { id } = request.params;

  const result = await getBackendNoticeById(id);

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendNotice = result.data as BackendNotice;
  const userMap = await userId2SimpleUser([backendNotice.createdBy, backendNotice.updatedBy]);

  return { status: 200, data: toNotice(backendNotice, userMap) };
};
