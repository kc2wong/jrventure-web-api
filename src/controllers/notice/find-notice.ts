import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toNotice } from '@mapper/notice-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { FindNoticeQueryParams, FindNoticeResponse } from '@openapi/index.ts';
import { findNotice as findBackendNotice } from '@openapi-client/api.ts';
import type { Notice as BackendNotice } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const findNotice = async (
  request: FastifyRequest<{
    Querystring: z.infer<typeof FindNoticeQueryParams>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindNoticeResponse>>> => {
  const result = await findBackendNotice(request.query ?? {});

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendNotices = (result.data?.items ?? []) as BackendNotice[];
  const userMap = await userId2SimpleUser(
    backendNotices.flatMap((n) => [n.createdBy, n.updatedBy]),
  );

  return {
    status: 200,
    data: {
      total: result.data?.total ?? 0,
      skip: result.data?.skip ?? 0,
      limit: result.data?.pageSize ?? 20,
      items: backendNotices.map((n) => toNotice(n, userMap)),
    },
  };
};
