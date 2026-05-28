import { toActivity } from '@mapper/activity-mapper.ts';
import type { participation as Participation, simpleUser as SimpleUser } from '@openapi/schemas/index.ts';
import type { Activity as BackendActivity, Participation as BackendParticipation } from '@openapi-client/api.ts';

export const toParticipation = (
  backendParticipation: BackendParticipation,
  activity: BackendActivity,
  userMap: Map<string, SimpleUser>,
): Participation => {
  return {
    id: backendParticipation.id,
    activityId: backendParticipation.activityId,
    studentId: backendParticipation.studentId,
    attendedAt: backendParticipation.attendedAt,
    status: backendParticipation.status,
    activity: toActivity(activity, userMap),
    createdBy: userMap.get(backendParticipation.createdBy)!,
    createdAt: backendParticipation.createdAt,
    updatedBy: userMap.get(backendParticipation.updatedBy)!,
    updatedAt: backendParticipation.updatedAt,
    version: backendParticipation.version,
  };
};
