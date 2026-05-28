import jwt from 'jsonwebtoken';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildApp } from '../src/app.ts';

vi.mock('../src/__generated__/openapi-client/sdk.gen.ts', () => ({
  findStudent: vi.fn(),
}));

import type { FastifyInstance } from 'fastify';
import { findStudent as mockFindStudent } from '../src/__generated__/openapi-client/sdk.gen.ts';

const JWT_SECRET = 'test-secret';

const validToken = jwt.sign(
  {
    userId: 'user-1',
    email: 'test@example.com',
    firstName: { en: 'Test', zhHant: '測試', zhHans: '测试' },
    lastName: { en: 'User', zhHant: '用戶', zhHans: '用户' },
    role: 'ADMIN',
    status: 'ACTIVE',
    menuItemId: [],
  },
  JWT_SECRET,
);

const mockStudentResponse = {
  data: { total: 0, skip: 0, pageSize: 20, items: [] },
  error: undefined,
  response: { status: 200 },
};

describe('GET /v1/students', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildApp();
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    vi.mocked(mockFindStudent).mockResolvedValue(mockStudentResponse as any);
  });

  describe('limit parameter', () => {
    it('returns 400 when limit exceeds maximum 100', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/v1/students?limit=101',
      });
      expect(response.statusCode).toBe(400);
    });

    it('accepts limit at maximum value 100', async () => {
      const response = await app.inject({
        method: 'GET',
        url: '/v1/students?limit=100',
        cookies: { accessToken: validToken },
      });
      expect(response.statusCode).toBe(200);
    });

    it('applies default limit of 20 when not specified', async () => {
      await app.inject({
        method: 'GET',
        url: '/v1/students',
        cookies: { accessToken: validToken },
      });
      expect(vi.mocked(mockFindStudent)).toHaveBeenCalledWith(
        expect.objectContaining({
          query: expect.objectContaining({ limit: 20 }),
        }),
      );
    });
  });
});
