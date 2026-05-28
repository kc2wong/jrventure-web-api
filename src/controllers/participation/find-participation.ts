import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toParticipation } from '@mapper/participation-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { FindParticipationQueryParams, FindParticipationResponse } from '@openapi/index.ts';
import { findParticipation as findBackendParticipation, getActivityById as getBackendActivityById } from '@openapi-client/api.ts';
import type { Activity as BackendActivity, Participation as BackendParticipation } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const findParticipation = async (
  request: FastifyRequest<{
    Querystring: z.infer<typeof FindParticipationQueryParams>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindParticipationResponse>>> => {
  const result = await findBackendParticipation(request.query ?? {});

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendParticipations = (result.data?.items ?? []) as BackendParticipation[];

  const uniqueActivityIds = [...new Set(backendParticipations.map((p) => p.activityId))];
  const activityEntries = await Promise.all(
    uniqueActivityIds.map(async (aid) => {
      const ar = await getBackendActivityById(aid);
      return { aid, ar };
    }),
  );

  const activityMap = new Map<string, BackendActivity>();
  for (const { aid, ar } of activityEntries) {
    if (!ar.error && ar.data) {
      activityMap.set(aid, ar.data as BackendActivity);
    }
  }

  const userIds = backendParticipations.flatMap((p) => [p.createdBy, p.updatedBy]);
  for (const { ar } of activityEntries) {
    if (!ar.error && ar.data) {
      const a = ar.data as BackendActivity;
      userIds.push(a.createdBy, a.updatedBy);
    }
  }
  const userMap = await userId2SimpleUser(userIds);

  return {
    status: 200,
    data: {
      total: result.data?.total ?? 0,
      skip: result.data?.skip ?? 0,
      limit: result.data?.pageSize ?? 20,
      items: backendParticipations.flatMap((p) => {
        const activity = activityMap.get(p.activityId);
        return activity ? [toParticipation(p, activity, userMap)] : [];
      }),
    },
  };
};
