import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toUser, userId2SimpleUser } from '@mapper/user-mapper.ts';
import { GetUserByIdResponse } from '@openapi/index.ts';
import { getUserById as getBackendUserById } from '@openapi-client/api.ts';
import type { User as BackendUser } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const getUserById = async (
  request: FastifyRequest<{ Params: { id: string } }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof GetUserByIdResponse>>> => {
  const { id } = request.params;

  const result = await getBackendUserById(id);

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendUser = result.data as BackendUser;
  const userMap = await userId2SimpleUser([backendUser.createdBy, backendUser.updatedBy]);

  return { status: 200, data: toUser(backendUser, userMap) };
};
