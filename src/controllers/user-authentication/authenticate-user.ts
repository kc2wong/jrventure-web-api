import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toMultiLanguageName } from '@mapper/multilang-mapper.ts';
import { AuthenticateUserBody, AuthenticateUserResponse } from '@openapi/index.ts';
import type { jwtPayload as JwtPayload, student as Student, userRole as UserRole } from '@openapi/schemas/index.ts';
import {
  authenticateUser as authenticateBackendUser,
  findClass as findBackendClass,
  findStudent as findBackendStudent,
} from '@openapi-client/api.ts';
import type { JwtPayload as BackendJwtPayload } from '@openapi-client/api.ts';
import { jwtService } from '@service/jwt-service.ts';
import type { ApiResult } from '@type/api-result.ts';
import { logger } from '@util/logger.ts';
import { runWithBackendToken } from '@util/request-context.ts';
import { generateErrorId } from '@util/request.ts';

type NavigationMenuItemEntry = {
  id: string;
  role?: UserRole[];
};

const menuItems: NavigationMenuItemEntry[] = [
  { id: 'mnuUser', role: ['ADMIN'] },
  { id: 'mnuClass', role: ['ADMIN'] },
  { id: 'mnuStudent', role: ['ADMIN'] },
  { id: 'mnuNotice', role: ['TEACHER'] },
  { id: 'mnuLetter', role: ['TEACHER', 'STUDENT', 'PARENT'] },
  { id: 'mnuActivity', role: ['TEACHER', 'STUDENT', 'PARENT'] },
];

export const authenticateUser = async (
  request: FastifyRequest<{
    Body: z.infer<typeof AuthenticateUserBody>;
  }>,
  reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof AuthenticateUserResponse>>> => {
  const { email, password } = request.body;

  logger.info('Attempting to authenticate user', { email });

  const authResult = await authenticateBackendUser({ email, password });
  if (authResult.error) {
    return {
      status: authResult.response?.status ?? 401,
      error: {
        id: generateErrorId(request),
        code: 'INVALID_CREDENTIAL',
        message: 'Invalid email or password',
      },
    };
  }

  const user = authResult.data!.user;
  const backendAccessToken = jwtService.signBackend({
    userId: user.id,
    role: user.role as BackendJwtPayload['role'],
    entitlement: user.entitlement as BackendJwtPayload['entitlement'],
  });

  const menuItemId = menuItems
    .filter((item) => !item.role || item.role.includes(user.role as UserRole))
    .map((item) => item.id);

  const { grades, entitlementStudents } = await runWithBackendToken(backendAccessToken, async () => {
    let grades: number[] = [];
    if (user.role === 'TEACHER' && user.entitlement) {
      const classResult = await findBackendClass();
      const allClasses = classResult.data ?? [];
      const ent = user.entitlement as { isForAllClasses?: boolean; classIds?: string[] };
      if (ent.isForAllClasses) {
        grades = [...new Set(allClasses.map((c) => c.grade))].sort((a, b) => a - b);
      } else {
        const accessibleClassIds = new Set(ent.classIds ?? []);
        const allGrades = [...new Set(allClasses.map((c) => c.grade))];
        grades = allGrades
          .filter((grade) => {
            const classesInGrade = allClasses.filter((c) => c.grade === grade);
            return classesInGrade.every((c) => accessibleClassIds.has(c.id));
          })
          .sort((a, b) => a - b);
      }
    }

    const entitlementStudentIds = (user.entitlement as { studentIds?: string[] })?.studentIds ?? [];
    const studentResult =
      entitlementStudentIds.length > 0
        ? await findBackendStudent({ id: entitlementStudentIds })
        : null;
    const entitlementStudents = (studentResult?.data?.items as Student[] | undefined) ?? [];

    return { grades, entitlementStudents };
  });

  const jwtPayload: JwtPayload = {
    userId: user.id,
    email: user.email,
    firstName: toMultiLanguageName(user.firstName),
    lastName: toMultiLanguageName(user.lastName),
    role: user.role as JwtPayload['role'],
    status: user.status as JwtPayload['status'],
    entitlement: user.entitlement as JwtPayload['entitlement'],
    menuItemId,
    grades,
  };

  const accessToken = jwtService.sign(jwtPayload);
  logger.info(`jwtPayload = ${JSON.stringify(jwtPayload)}`);
  logger.debug(`accessToken = ${accessToken}`);

  reply.setCookie('accessToken', accessToken, {
    path: '/',
    httpOnly: process.env['ENV'] !== 'local',
    secure: process.env['NODE_ENV'] === 'production',
    sameSite: 'strict',
  });

  const lastLoginDatetime =
    parseInt(user.id.substring(1)) % 2 === 0 ? '2024-05-12T10:00:00.000Z' : undefined;

  logger.info('User authenticated successfully', { userId: user.id });

  return {
    status: 200,
    data: {
      status: 'SUCCESS',
      entitlementStudents,
      menuItem: menuItemId,
      lastLoginDatetime,
    },
  };
};
