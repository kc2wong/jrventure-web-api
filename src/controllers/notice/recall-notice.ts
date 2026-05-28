import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toNotice } from '@mapper/notice-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { RecallNoticeBody, RecallNoticeResponse } from '@openapi/index.ts';
import { getNoticeById as getBackendNoticeById, updateNoticeById as updateBackendNoticeById } from '@openapi-client/api.ts';
import type { Notice as BackendNotice } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const recallNotice = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: z.infer<typeof RecallNoticeBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof RecallNoticeResponse>>> => {
  const { id } = request.params;
  const { version } = request.body;

  const getResult = await getBackendNoticeById(id);

  if (getResult.error) {
    return { status: getResult.response?.status ?? 500, error: toApiError(request, getResult.error) };
  }

  const existing = getResult.data as BackendNotice;

  const updateBody =
    'forGrade' in existing
      ? {
          version,
          title: existing.title,
          content: existing.content,
          dueAt: existing.dueAt,
          isAcknowledgementRequired: existing.isAcknowledgementRequired,
          status: 'RECALLED' as const,
          forGrade: existing.forGrade,
        }
      : {
          version,
          title: existing.title,
          content: existing.content,
          dueAt: existing.dueAt,
          isAcknowledgementRequired: existing.isAcknowledgementRequired,
          status: 'RECALLED' as const,
          forClass: existing.forClass,
        };

  const updateResult = await updateBackendNoticeById(id, updateBody);

  if (updateResult.error) {
    return { status: updateResult.response?.status ?? 500, error: toApiError(request, updateResult.error) };
  }

  const backendNotice = updateResult.data as BackendNotice;
  const userMap = await userId2SimpleUser([backendNotice.createdBy, backendNotice.updatedBy]);

  return { status: 200, data: toNotice(backendNotice, userMap) };
};
