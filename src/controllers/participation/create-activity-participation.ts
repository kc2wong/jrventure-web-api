import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toParticipation } from '@mapper/participation-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { CreateActivityParticipationBody, GetParticipationByIdResponse } from '@openapi/index.ts';
import { createActivityParticipation as createBackendActivityParticipation, getActivityById as getBackendActivityById } from '@openapi-client/api.ts';
import type { Activity as BackendActivity, Participation as BackendParticipation } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const createActivityParticipation = async (
  request: FastifyRequest<{
    Body: z.infer<typeof CreateActivityParticipationBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetParticipationByIdResponse>>> => {
  const { studentId, activityId } = request.body;

  const result = await createBackendActivityParticipation({ studentId, activityId });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendParticipation = result.data as BackendParticipation;

  const [activityResult, userMap] = await Promise.all([
    getBackendActivityById(backendParticipation.activityId),
    userId2SimpleUser([backendParticipation.createdBy, backendParticipation.updatedBy]),
  ]);

  if (activityResult.error) {
    return { status: activityResult.response?.status ?? 500, error: toApiError(request, activityResult.error) };
  }

  const activity = activityResult.data as BackendActivity;
  const activityUserMap = await userId2SimpleUser([activity.createdBy, activity.updatedBy]);
  for (const [k, v] of activityUserMap) {
    userMap.set(k, v);
  }

  return { status: 201, data: toParticipation(backendParticipation, activity, userMap) };
};
