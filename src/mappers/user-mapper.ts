import { toMultiLanguageName } from '@mapper/multilang-mapper.ts';
import type { simpleUser as SimpleUser, user as User, userCreation as UserCreation } from '@openapi/schemas/index.ts';
import type {
  MultiLanguageName as BackendMultiLanguageName,
  User as BackendUser,
  UserCreation as BackendUserCreation,
} from '@openapi-client/api.ts';
import { findUser as findBackendUser } from '@openapi-client/api.ts';

const toSimpleUser = (user: BackendUser): SimpleUser => ({
  email: user.email,
  firstName: toMultiLanguageName(user.firstName),
  lastName: toMultiLanguageName(user.lastName),
});

const fallbackUser = (id: string): SimpleUser => ({
  email: id,
  firstName: { en: '' },
  lastName: { en: '' },
});

export const userId2SimpleUser = async (
  userIds: string[],
): Promise<Map<string, SimpleUser>> => {
  const uniqueIds = [...new Set(userIds.filter(Boolean))];
  const userMap = new Map<string, SimpleUser>();
  if (uniqueIds.length === 0) {
    return userMap;
  }

  const result = await findBackendUser({ id: uniqueIds });

  for (const user of (result.data?.items as BackendUser[] | undefined) ?? []) {
    userMap.set(user.id, toSimpleUser(user));
  }

  for (const id of uniqueIds) {
    if (!userMap.has(id)) {
      userMap.set(id, fallbackUser(id));
    }
  }

  return userMap;
};

const toBackendName = (name: UserCreation['firstName']): BackendMultiLanguageName => {
  const n = name as unknown as { en?: string; zhHant?: string; zhHans?: string };
  return { langOne: n.en, langTwo: n.zhHant, langThree: n.zhHans } as BackendMultiLanguageName;
};

export const toBackendUserCreation = (body: UserCreation): BackendUserCreation => {
  return {
    email: body.email,
    firstName: toBackendName(body.firstName),
    lastName: toBackendName(body.lastName),
    role: body.role,
    status: body.status,
    entitlement: body.entitlement as BackendUserCreation['entitlement'],
  };
};

export const toUser = (backendUser: BackendUser, userMap: Map<string, SimpleUser>): User => {
  return {
    id: backendUser.id,
    email: backendUser.email,
    firstName: toMultiLanguageName(backendUser.firstName),
    lastName: toMultiLanguageName(backendUser.lastName),
    role: backendUser.role as User['role'],
    status: backendUser.status as User['status'],
    entitlement: backendUser.entitlement as User['entitlement'],
    createdBy: userMap.get(backendUser.createdBy)!,
    createdAt: backendUser.createdAt,
    updatedBy: userMap.get(backendUser.updatedBy)!,
    updatedAt: backendUser.updatedAt,
    version: backendUser.version,
  };
};
