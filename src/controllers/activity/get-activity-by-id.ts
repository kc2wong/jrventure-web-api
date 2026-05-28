import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toActivity } from '@mapper/activity-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { GetActivityByIdResponse } from '@openapi/index.ts';
import { getActivityById as getBackendActivityById } from '@openapi-client/api.ts';
import type { Activity as BackendActivity } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const getActivityById = async (
  request: FastifyRequest<{
    Params: { id: string };
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetActivityByIdResponse>>> => {
  const { id } = request.params;

  const result = await getBackendActivityById(id);

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendActivity = result.data as BackendActivity;
  const userMap = await userId2SimpleUser([backendActivity.createdBy, backendActivity.updatedBy]);

  return { status: 200, data: toActivity(backendActivity, userMap) };
};
