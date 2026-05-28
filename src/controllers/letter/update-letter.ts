import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toLetter } from '@mapper/letter-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { UpdateLetterByIdBody, UpdateLetterByIdResponse } from '@openapi/index.ts';
import { updateLetterById as updateBackendLetterById, getNoticeById as getBackendNoticeById } from '@openapi-client/api.ts';
import type { Letter as BackendLetter, Notice as BackendNotice } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const updateLetter = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: z.infer<typeof UpdateLetterByIdBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof UpdateLetterByIdResponse>>> => {
  const { id } = request.params;
  const { status, version } = request.body;

  const result = await updateBackendLetterById(id, { status, version });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendLetter = result.data as BackendLetter;

  const [noticeResult, userMap] = await Promise.all([
    getBackendNoticeById(backendLetter.noticeId),
    userId2SimpleUser(
      [backendLetter.createdBy, backendLetter.updatedBy, backendLetter.acknowledgedBy].filter(
        Boolean,
      ) as string[],
    ),
  ]);

  if (noticeResult.error) {
    return { status: noticeResult.response?.status ?? 500, error: toApiError(request, noticeResult.error) };
  }

  return { status: 200, data: toLetter(backendLetter, noticeResult.data as BackendNotice, userMap) };
};
