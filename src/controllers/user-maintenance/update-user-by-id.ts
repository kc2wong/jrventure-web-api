import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toBackendUserCreation, toUser, userId2SimpleUser } from '@mapper/user-mapper.ts';
import { GetUserByIdResponse, UpdateUserByIdBody } from '@openapi/index.ts';
import { updateUserById as updateBackendUserById } from '@openapi-client/api.ts';
import type { User as BackendUser } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const updateUserById = async (
  request: FastifyRequest<{
    Params: { id: string };
    Body: z.infer<typeof UpdateUserByIdBody>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetUserByIdResponse>>> => {
  const { id } = request.params;
  const { version, ...userCreation } = request.body;

  const result = await updateBackendUserById(id, { version, ...toBackendUserCreation(userCreation) });

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendUser = result.data as BackendUser;
  const userMap = await userId2SimpleUser([backendUser.createdBy, backendUser.updatedBy]);

  return { status: 200, data: toUser(backendUser, userMap) };
};
