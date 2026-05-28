import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toParticipation } from '@mapper/participation-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { GetParticipationByIdResponse } from '@openapi/index.ts';
import {
  getActivityById as getBackendActivityById,
  getParticipationById as getBackendParticipationById,
} from '@openapi-client/api.ts';
import type { Activity as BackendActivity, Participation as BackendParticipation } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const getParticipationById = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetParticipationByIdResponse>>> => {
  const { id } = request.params;

  const result = await getBackendParticipationById(id);

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendParticipation = result.data as BackendParticipation;

  const activityResult = await getBackendActivityById(backendParticipation.activityId);

  if (activityResult.error) {
    return { status: activityResult.response?.status ?? 500, error: toApiError(request, activityResult.error) };
  }

  const activity = activityResult.data as BackendActivity;
  const userMap = await userId2SimpleUser([
    backendParticipation.createdBy,
    backendParticipation.updatedBy,
    activity.createdBy,
    activity.updatedBy,
  ]);

  return { status: 200, data: toParticipation(backendParticipation, activity, userMap) };
};
