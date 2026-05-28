import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toMultiLanguageName } from '@mapper/multilang-mapper.ts';
import { userId2SimpleUser } from '@mapper/user-mapper.ts';
import { FindStudentQueryParams, FindStudentResponse } from '@openapi/index.ts';
import { findStudent as findBackendStudent } from '@openapi-client/api.ts';
import type { Student as BackendStudent } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { logger } from '@util/logger';
import { toApiError } from '@util/request.ts';

export const findStudent = async (
  request: FastifyRequest<{ Querystring: z.infer<typeof FindStudentQueryParams> }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindStudentResponse>>> => {
  const result = await findBackendStudent(request.query);

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendStudents = (result.data?.items as BackendStudent[] | undefined) ?? [];

  const userMap = await userId2SimpleUser(
    backendStudents.flatMap((s) => [s.createdBy, s.updatedBy]),
  );

  const items = backendStudents.map((s) => ({
    id: s.id,
    classId: s.classId,
    studentNumber: s.studentNumber,
    firstName: toMultiLanguageName(s.firstName),
    lastName: toMultiLanguageName(s.lastName),
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
    version: s.version,
    createdBy: userMap.get(s.createdBy)!,
    updatedBy: userMap.get(s.updatedBy)!,
  }));
  logger.info(`backendStudents = ${JSON.stringify(items)}`);

  return {
    status: 200,
    data: {
      total: result.data?.total ?? 0,
      skip: result.data?.skip ?? 0,
      limit: result.data?.pageSize ?? 20,
      items,
    },
  };
};
