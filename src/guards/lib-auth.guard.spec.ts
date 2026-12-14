import {
  ExecutionContext,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { of, throwError } from 'rxjs';
import {
  ALLOW_INACTIVE_ROLE_KEY,
  ANY_REQUIRED_PERMISSION_KEY,
  AUTH_PATTERNS,
  IS_PUBLIC_KEY,
  REQUIRED_PERMISSION_KEY,
} from '../constants/auth.constants';
import { AuthVerificationMode } from '../types/auth.types';
import { LibAuthGuard } from './lib-auth.guard';

function createHttpContext(authorization?: string) {
  const request: Record<string, any> = {
    headers: authorization ? { authorization } : {},
  };
  const handler = () => undefined;
  class DummyController {}

  const context = {
    getHandler: () => handler,
    getClass: () => DummyController,
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;

  return { context, request };
}

function createReflectorMock(metadata: Record<string, any> = {}) {
  return {
    getAllAndOverride: jest.fn((key: string) => metadata[key]),
  } as unknown as Reflector;
}

describe('LibAuthGuard', () => {
  const secret = 'test-secret-with-more-than-32-characters-001';
  const jwtService = new JwtService({ secret });

  it('allows routes decorated with @Public()', async () => {
    const guard = new LibAuthGuard(
      createReflectorMock({ [IS_PUBLIC_KEY]: true }),
      jwtService,
      undefined,
      { mode: AuthVerificationMode.STATELESS, jwtSecret: secret },
    );

    const { context } = createHttpContext();
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it('rejects missing bearer token', async () => {
    const guard = new LibAuthGuard(
      createReflectorMock(),
      jwtService,
      undefined,
      { mode: AuthVerificationMode.STATELESS, jwtSecret: secret },
    );

    const { context } = createHttpContext();
    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('validates local TokenVerifier in embedded LibsAuthModule mode', async () => {
    const token = jwtService.sign({
      sub: 'user-local',
      roleId: 'role-admin',
      tokenType: 'access',
    });

    const localVerifier = {
      verifyToken: jest.fn(async () => ({
        valid: true,
        user: {
          id: 'user-local',
          roleId: 'role-admin',
          isSuperAdmin: true,
          permissions: { PROJECT: ['LIST', 'CREATE'] },
        },
      })),
    };

    const guard = new LibAuthGuard(
      createReflectorMock({
        [REQUIRED_PERMISSION_KEY]: { resource: 'PROJECT', action: 'CREATE' },
      }),
      jwtService,
      undefined,
      { mode: AuthVerificationMode.LOCAL, jwtSecret: secret },
      localVerifier,
    );

    const { context, request } = createHttpContext(`Bearer ${token}`);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(localVerifier.verifyToken).toHaveBeenCalledWith(token, false);
    expect(request.currentUser.id).toBe('user-local');
  });

  it('validates stateless JWT and enforces @RequirePermission()', async () => {
    const token = jwtService.sign({
      sub: 'user-1',
      roleId: 'role-1',
      isSuperAdmin: true,
      permissions: { CONTACT: ['LIST', 'UPDATE'] },
      tokenType: 'access',
    });

    const guard = new LibAuthGuard(
      createReflectorMock({
        [REQUIRED_PERMISSION_KEY]: { resource: 'CONTACT', action: 'LIST' },
      }),
      jwtService,
      undefined,
      { mode: AuthVerificationMode.STATELESS, jwtSecret: secret },
    );

    const { context, request } = createHttpContext(`Bearer ${token}`);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.currentUser.id).toBe('user-1');
    expect(request.currentUser.isSuperAdmin).toBe(true);

    const deniedGuard = new LibAuthGuard(
      createReflectorMock({
        [REQUIRED_PERMISSION_KEY]: { resource: 'CONTACT', action: 'DELETE' },
      }),
      jwtService,
      undefined,
      { mode: AuthVerificationMode.STATELESS, jwtSecret: secret },
    );
    await expect(deniedGuard.canActivate(context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('verifies token via RPC in HYBRID mode and caches result', async () => {
    const token = jwtService.sign(
      { sub: 'user-2', tokenType: 'access' },
      { expiresIn: 300 },
    );

    const authClient = {
      send: jest.fn(() =>
        of({
          valid: true,
          user: {
            id: 'user-2',
            roleId: 'role-admin',
            isSuperAdmin: true,
            permissions: { PROJECT: ['CREATE'] },
          },
        }),
      ),
    } as any;

    const guard = new LibAuthGuard(
      createReflectorMock({
        [ALLOW_INACTIVE_ROLE_KEY]: false,
        [ANY_REQUIRED_PERMISSION_KEY]: [
          { resource: 'PROJECT', action: 'CREATE' },
        ],
      }),
      jwtService,
      authClient,
      {
        mode: AuthVerificationMode.HYBRID,
        jwtSecret: secret,
        cacheTtlMs: 10_000,
      },
    );

    const first = createHttpContext(`Bearer ${token}`);
    await expect(guard.canActivate(first.context)).resolves.toBe(true);
    expect(authClient.send).toHaveBeenCalledWith(AUTH_PATTERNS.VERIFY_TOKEN, {
      token,
      allowInactiveRole: false,
    });

    const second = createHttpContext(`Bearer ${token}`);
    await expect(guard.canActivate(second.context)).resolves.toBe(true);
    expect(authClient.send).toHaveBeenCalledTimes(1);
  });

  it('rejects revoked tokens returned by RPC', async () => {
    const token = jwtService.sign({ sub: 'user-3', tokenType: 'access' });
    const authClient = {
      send: jest.fn(() =>
        of({ valid: false, reason: 'Access token has been revoked' }),
      ),
    } as any;

    const guard = new LibAuthGuard(
      createReflectorMock(),
      jwtService,
      authClient,
      {
        mode: AuthVerificationMode.HYBRID,
        jwtSecret: secret,
        cacheTtlMs: 0,
      },
    );

    const { context } = createHttpContext(`Bearer ${token}`);
    await expect(guard.canActivate(context)).rejects.toThrow(
      'Access token has been revoked',
    );
  });

  it('fails closed on RPC error unless fallbackToStatelessOnRpcError is enabled', async () => {
    const token = jwtService.sign({
      sub: 'user-4',
      roleId: 'role-4',
      tokenType: 'access',
    });
    const authClient = {
      send: jest.fn(() => throwError(() => new Error('ECONNREFUSED'))),
    } as any;

    const strictGuard = new LibAuthGuard(
      createReflectorMock(),
      jwtService,
      authClient,
      {
        mode: AuthVerificationMode.HYBRID,
        jwtSecret: secret,
        fallbackToStatelessOnRpcError: false,
      },
    );

    await expect(
      strictGuard.canActivate(createHttpContext(`Bearer ${token}`).context),
    ).rejects.toThrow(UnauthorizedException);

    const fallbackGuard = new LibAuthGuard(
      createReflectorMock(),
      jwtService,
      authClient,
      {
        mode: AuthVerificationMode.HYBRID,
        jwtSecret: secret,
        fallbackToStatelessOnRpcError: true,
      },
    );

    const { context, request } = createHttpContext(`Bearer ${token}`);
    await expect(fallbackGuard.canActivate(context)).resolves.toBe(true);
    expect(request.currentUser.id).toBe('user-4');
  });
});
