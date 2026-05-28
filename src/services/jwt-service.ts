import jwt from 'jsonwebtoken';

import type { jwtPayload as JwtPayload } from '@openapi/schemas/index.ts';
import type { JwtPayload as BackendJwtPayload } from '@openapi-client/api.ts';

const JWT_SECRET = process.env['JWT_SECRET'] ?? 'supersecret';

export const jwtService = {
  sign(payload: JwtPayload): string {
    return jwt.sign(payload as object, JWT_SECRET);
  },

  verify(token: string): JwtPayload {
    return jwt.verify(token, JWT_SECRET) as JwtPayload;
  },

  signBackend(payload: BackendJwtPayload): string {
    return jwt.sign(payload as object, JWT_SECRET);
  },

  convert(webapiAccessToken: string): string {
    const webapiPayload = this.verify(webapiAccessToken);
    const backendPayload: BackendJwtPayload = {
      userId: webapiPayload.userId,
      role: webapiPayload.role,
      entitlement: webapiPayload.entitlement as BackendJwtPayload['entitlement'],
    };
    return this.signBackend(backendPayload);
  },
};
