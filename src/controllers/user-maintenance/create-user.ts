import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toBackendUserCreation, toUser, userId2SimpleUser } from '@mapper/user-mapper.ts';
import { CreateUserBody, GetUserByIdResponse } from '@openapi/index.ts';
import { createUser as createBackendUser } from '@openapi-client/api.ts';
import type { User as BackendUser } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const createUser = async (
  request: FastifyRequest<{
    Body: z.infer<typeof CreateUserBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetUserByIdResponse>>> => {
  const result = await createBackendUser(toBackendUserCreation(request.body));

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendUser = result.data as BackendUser;
  const userMap = await userId2SimpleUser([backendUser.createdBy, backendUser.updatedBy]);

  return { status: 201, data: toUser(backendUser, userMap) };
};
