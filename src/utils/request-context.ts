import { AsyncLocalStorage } from 'async_hooks';

export const backendTokenStorage = new AsyncLocalStorage<string>();

export const runWithBackendToken = <T>(token: string, fn: () => Promise<T>): Promise<T> =>
  new Promise<T>((resolve, reject) => {
    backendTokenStorage.run(token, () => fn().then(resolve, reject));
  });
