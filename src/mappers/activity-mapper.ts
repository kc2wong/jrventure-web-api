import { toMultiLanguageName, toMultiLanguageText } from '@mapper/multilang-mapper.ts';
import type { activity as Activity, simpleUser as SimpleUser } from '@openapi/schemas/index.ts';
import type { Activity as BackendActivity } from '@openapi-client/api.ts';

type WithParticipation = { withParticipation?: boolean | null };

export const toActivity = (
  backendActivity: BackendActivity & WithParticipation,
  userMap: Map<string, SimpleUser>,
): Activity & WithParticipation => {
  const base = {
    id: backendActivity.id,
    category: backendActivity.category,
    description: toMultiLanguageName(backendActivity.description),
    venue: toMultiLanguageName(backendActivity.venue),
    detail: toMultiLanguageText(backendActivity.detail),
    maxNumOfParticipant: backendActivity.maxNumOfParticipant,
    startDate: backendActivity.startDate,
    endDate: backendActivity.endDate,
    status: backendActivity.status,
    createdBy: userMap.get(backendActivity.createdBy)!,
    createdAt: backendActivity.createdAt,
    updatedBy: userMap.get(backendActivity.updatedBy)!,
    updatedAt: backendActivity.updatedAt,
    version: backendActivity.version,
    withParticipation: backendActivity.withParticipation,
  };

  if ('forGrade' in backendActivity) {
    return { ...base, forGrade: backendActivity.forGrade };
  }
  return { ...base, forClass: backendActivity.forClass };
};
