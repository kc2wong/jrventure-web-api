import { toMultiLanguageName, toMultiLanguageText } from '@mapper/multilang-mapper.ts';
import type { notice as Notice, simpleUser as SimpleUser } from '@openapi/schemas/index.ts';
import type { Notice as BackendNotice } from '@openapi-client/api.ts';

export const toNotice = (backendNotice: BackendNotice, userMap: Map<string, SimpleUser>): Notice => {
  const base = {
    id: backendNotice.id,
    distributedBy: backendNotice.distributedBy,
    distributedAt: backendNotice.distributedAt,
    title: toMultiLanguageName(backendNotice.title),
    content: toMultiLanguageText(backendNotice.content),
    dueAt: backendNotice.dueAt,
    isAcknowledgementRequired: backendNotice.isAcknowledgementRequired,
    status: backendNotice.status,
    createdBy: userMap.get(backendNotice.createdBy)!,
    createdAt: backendNotice.createdAt,
    updatedBy: userMap.get(backendNotice.updatedBy)!,
    updatedAt: backendNotice.updatedAt,
    version: backendNotice.version,
  };

  if ('forGrade' in backendNotice) {
    return { ...base, forGrade: backendNotice.forGrade };
  }
  return { ...base, forClass: backendNotice.forClass };
};
