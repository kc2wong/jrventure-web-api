import axios, { type AxiosRequestConfig } from 'axios';

import { backendTokenStorage } from './request-context.ts';

export type BackendResponse<T> =
  | { data: T; error: undefined; response: { status: number } }
  | { data: undefined; error: unknown; response: { status: number } };

export const backendMutator = async <T>(
  config: AxiosRequestConfig,
): Promise<BackendResponse<T>> => {
  const token = backendTokenStorage.getStore();
  try {
    const response = await axios({
      baseURL: process.env['BACKEND_URL'] ?? 'http://localhost:3000',
      ...config,
      headers: {
        ...config.headers,
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
    });
    return { data: response.data as T, error: undefined, response: { status: response.status } };
  } catch (err) {
    if (axios.isAxiosError(err) && err.response) {
      return {
        data: undefined,
        error: err.response.data,
        response: { status: err.response.status },
      };
    }
    return { data: undefined, error: err, response: { status: 500 } };
  }
};
