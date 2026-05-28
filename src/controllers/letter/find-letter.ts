import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toLetter } from '@mapper/letter-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { FindLetterQueryParams, FindLetterResponse } from '@openapi/index.ts';
import { findLetter as findBackendLetter, findNotice as findBackendNotice } from '@openapi-client/api.ts';
import type { Letter as BackendLetter, Notice as BackendNotice } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { logger } from '@util/logger';
import { toApiError } from '@util/request.ts';

export const findLetter = async (
  request: FastifyRequest<{
    Querystring: z.infer<typeof FindLetterQueryParams>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindLetterResponse>>> => {
  const { noticeId, skip, limit } = request.query ?? {};

  const result = await findBackendLetter({ noticeId, skip, limit });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendLetters = (result.data?.items ?? []) as BackendLetter[];

  const uniqueNoticeIds = [...new Set(backendLetters.map((l) => l.noticeId))];
  const noticeResult = await findBackendNotice({
    id: uniqueNoticeIds,
    limit: uniqueNoticeIds.length || 1,
  });

  const noticeMap = new Map<string, BackendNotice>();
  if (!noticeResult.error) {
    for (const notice of (noticeResult.data?.items ?? []) as BackendNotice[]) {
      noticeMap.set(notice.id, notice);
    }
  } else {
    logger.warn(`findNotice failed: status=${noticeResult.response?.status} error=${JSON.stringify(noticeResult.error)}`);
  }
  logger.info(`noticeMap keys = ${JSON.stringify([...noticeMap.keys()])}`);

  const userIds = backendLetters.flatMap((l) =>
    [l.createdBy, l.updatedBy, l.acknowledgedBy].filter(Boolean) as string[],
  );
  const userMap = await userId2SimpleUser(userIds);
  logger.info(`userMap keys = ${JSON.stringify([...userMap.keys()])}`);

  return {
    status: 200,
    data: {
      total: result.data?.total ?? 0,
      skip: result.data?.skip ?? 0,
      limit: result.data?.pageSize ?? 20,
      items: backendLetters.flatMap((l) => {
        const notice = noticeMap.get(l.noticeId);
        return notice ? [toLetter(l, notice, userMap)] : [];
      }),
    },
  };
};
