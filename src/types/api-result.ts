export type ApiError = {
  id: string;
  code: string;
  parameter?: string[];
  message: string;
};

export type ApiResult<T> =
  | { status: 200 | 201 | 202; data: T; error?: undefined }
  | { status: 204; data?: undefined; error?: undefined }
  | { status: number; data?: undefined; error: ApiError };
