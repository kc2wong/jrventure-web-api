import type { FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';

import { toUser, userId2SimpleUser } from '@mapper/user-mapper.ts';
import { FindUserQueryParams, FindUserResponse } from '@openapi/index.ts';
import { findUser as findBackendUser } from '@openapi-client/api.ts';
import type { User as BackendUser } from '@openapi-client/api.ts';
import type { ApiResult } from '@type/api-result.ts';
import { toApiError } from '@util/request.ts';

export const findUser = async (
  request: FastifyRequest<{
    Querystring: z.infer<typeof FindUserQueryParams>;
  }>,
  _reply: FastifyReply,
): Promise<ApiResult<z.infer<typeof FindUserResponse>>> => {
  const result = await findBackendUser(request.query ?? {});

  if (result.error) {
    return { status: result.response?.status ?? 500, error: toApiError(request, result.error) };
  }

  const backendUsers = (result.data?.items ?? []) as BackendUser[];
  const userMap = await userId2SimpleUser(backendUsers.flatMap((u) => [u.createdBy, u.updatedBy]));

  return {
    status: 200,
    data: {
      total: result.data?.total ?? 0,
      skip: result.data?.skip ?? 0,
      limit: result.data?.pageSize ?? 20,
      items: backendUsers.map((u) => toUser(u, userMap)),
    },
  };
};
