import { toMultiLanguageName, toMultiLanguageText } from '@mapper/multilang-mapper.ts';
import type { letter as Letter, simpleUser as SimpleUser } from '@openapi/schemas/index.ts';
import type { Letter as BackendLetter, Notice as BackendNotice } from '@openapi-client/api.ts';

export const toLetter = (
  backendLetter: BackendLetter,
  notice: BackendNotice,
  userMap: Map<string, SimpleUser>,
): Letter => {
  return {
    id: backendLetter.id,
    noticeId: backendLetter.noticeId,
    title: toMultiLanguageName(notice.title),
    content: toMultiLanguageText(notice.content),
    studentId: backendLetter.studentId,
    acknowledgedAt: backendLetter.acknowledgedAt,
    acknowledgedBy: backendLetter.acknowledgedBy
      ? userMap.get(backendLetter.acknowledgedBy)
      : undefined,
    status: backendLetter.status,
    createdBy: userMap.get(backendLetter.createdBy)!,
    createdAt: backendLetter.createdAt,
    updatedBy: userMap.get(backendLetter.updatedBy)!,
    updatedAt: backendLetter.updatedAt,
    version: backendLetter.version,
  };
};
