import { ExecutionContext, HttpException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RATE_LIMIT_KEY } from '../constants/auth.constants';
import { RateLimitGuard } from './rate-limit.guard';

function createContext(ip: string, body: Record<string, any> = {}) {
  const headers: Record<string, string> = {};
  return {
    context: {
      getHandler: () => () => undefined,
      getClass: () => class TestController {},
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'POST',
          path: '/v1/auth/login',
          route: { path: '/v1/auth/login' },
          ip,
          body,
        }),
        getResponse: () => ({
          setHeader: (k: string, v: string) => {
            headers[k] = v;
          },
        }),
      }),
    } as unknown as ExecutionContext,
    headers,
  };
}

describe('RateLimitGuard', () => {
  it('allows requests under limit and throws 429 once exceeded', () => {
    const reflector = {
      getAllAndOverride: jest.fn((key: string) =>
        key === RATE_LIMIT_KEY ? { limit: 2, windowSeconds: 60 } : undefined,
      ),
    } as unknown as Reflector;

    const guard = new RateLimitGuard(reflector);

    expect(guard.canActivate(createContext('10.0.0.1').context)).toBe(true);
    expect(guard.canActivate(createContext('10.0.0.1').context)).toBe(true);

    const third = createContext('10.0.0.1');
    expect(() => guard.canActivate(third.context)).toThrow(HttpException);
    expect(Number(third.headers['Retry-After'])).toBeGreaterThan(0);
  });
});
