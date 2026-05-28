import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toActivity } from '@mapper/activity-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { FindActivityQueryParams, FindActivityResponse } from '@openapi/index.ts';
import { findActivity as findBackendActivity } from '@openapi-client/api.ts';
import type { FindActivity200ItemsItem as BackendActivity } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const findActivity = async (
  request: FastifyRequest<{
    Querystring: z.infer<typeof FindActivityQueryParams>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindActivityResponse>>> => {
  const result = await findBackendActivity(request.query ?? {});

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendActivities = (result.data?.items ?? []) as BackendActivity[];
  const userMap = await userId2SimpleUser(
    backendActivities.flatMap((a) => [a.createdBy, a.updatedBy]),
  );

  return {
    status: 200,
    data: {
      total: result.data?.total ?? 0,
      skip: result.data?.skip ?? 0,
      limit: result.data?.pageSize ?? 20,
      items: backendActivities.map((a) => toActivity(a, userMap)),
    },
  };
};
