import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toParticipation } from '@mapper/participation-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { GetParticipationByIdResponse, UpdateParticipationByIdBody } from '@openapi/index.ts';
import {
  getActivityById as getBackendActivityById,
  updateParticipationById as updateBackendParticipationById,
} from '@openapi-client/api.ts';
import type { Activity as BackendActivity, Participation as BackendParticipation } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const updateParticipationById = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: z.infer<typeof UpdateParticipationByIdBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetParticipationByIdResponse>>> => {
  const { id } = request.params;
  const { version, status, attendedAt } = request.body;

  const result = await updateBackendParticipationById(id, { version, status, attendedAt });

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

  return { status: 200, data: toParticipation(backendParticipation, activity, userMap) };
};
