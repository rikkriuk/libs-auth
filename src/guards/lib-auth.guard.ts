import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  Logger,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices';
import type { Request } from 'express';
import { firstValueFrom, timeout } from 'rxjs';
import {
  ALLOW_INACTIVE_ROLE_KEY,
  ANY_REQUIRED_PERMISSION_KEY,
  AUTH_CLIENT_TOKEN,
  AUTH_MODULE_OPTIONS_TOKEN,
  AUTH_PATTERNS,
  IS_PUBLIC_KEY,
  LOCAL_AUTH_VERIFIER_TOKEN,
  REQUIRED_PERMISSION_KEY,
} from '../constants/auth.constants';
import { hasAnyPermission, hasPermission } from '../helpers/permission.helper';
import {
  AuthVerificationMode,
  type AccessTokenPayload,
  type AuthClientModuleOptions,
  type AuthenticatedUser,
  type PermissionRequirement,
  type TokenVerifier,
  type VerifyTokenRpcRequest,
  type VerifyTokenRpcResponse,
} from '../types/auth.types';

interface AuthenticatedRequest extends Request {
  currentUser?: AuthenticatedUser;
}

interface CacheEntry {
  user: AuthenticatedUser;
  expiresAt: number;
}

const MAX_CACHE_ENTRIES = 5_000;
const DEFAULT_RPC_TIMEOUT_MS = 3_000;
const DEFAULT_CACHE_TTL_MS = 15_000;

@Injectable()
export class LibAuthGuard implements CanActivate {
  private readonly logger = new Logger(LibAuthGuard.name);
  private readonly verificationCache = new Map<string, CacheEntry>();

  constructor(
    private readonly reflector: Reflector,
    @Optional() private readonly jwtService?: JwtService,
    @Optional()
    @Inject(AUTH_CLIENT_TOKEN)
    private readonly authClient?: ClientProxy,
    @Optional()
    @Inject(AUTH_MODULE_OPTIONS_TOKEN)
    private readonly options: AuthClientModuleOptions = {},
    @Optional()
    @Inject(LOCAL_AUTH_VERIFIER_TOKEN)
    private readonly localVerifier?: TokenVerifier,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const handlerTargets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean>(
      IS_PUBLIC_KEY,
      handlerTargets,
    );
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request.headers.authorization);

    const allowInactiveRole =
      this.reflector.getAllAndOverride<boolean>(
        ALLOW_INACTIVE_ROLE_KEY,
        handlerTargets,
      ) ?? false;

    const mode = this.options?.mode ?? AuthVerificationMode.HYBRID;

    let localPayload: AccessTokenPayload | null = null;
    if (mode !== AuthVerificationMode.REMOTE) {
      localPayload = this.verifyJwtLocally(token);
    }

    let user: AuthenticatedUser;
    if (this.localVerifier) {
      const response = await this.localVerifier.verifyToken(
        token,
        allowInactiveRole,
      );
      if (!response.valid || !response.user) {
        throw new UnauthorizedException(
          response.reason ?? 'Invalid or revoked access token',
        );
      }
      user = response.user;
    } else if (mode === AuthVerificationMode.STATELESS) {
      if (!localPayload) {
        throw new UnauthorizedException('Access token verification unavailable');
      }
      user = this.toUserFromPayload(localPayload);
    } else {
      user = await this.verifyWithMicroservice(
        token,
        allowInactiveRole,
        mode,
        localPayload,
      );
    }

    const requiredPermission =
      this.reflector.getAllAndOverride<PermissionRequirement>(
        REQUIRED_PERMISSION_KEY,
        handlerTargets,
      );
    if (
      requiredPermission &&
      !hasPermission(user.permissions, requiredPermission)
    ) {
      throw new ForbiddenException('Access is not allowed');
    }

    const anyRequiredPermissions =
      this.reflector.getAllAndOverride<PermissionRequirement[]>(
        ANY_REQUIRED_PERMISSION_KEY,
        handlerTargets,
      );
    if (
      anyRequiredPermissions &&
      anyRequiredPermissions.length > 0 &&
      !hasAnyPermission(user.permissions, anyRequiredPermissions)
    ) {
      throw new ForbiddenException('Access is not allowed');
    }

    request.currentUser = user;
    return true;
  }

  private extractBearerToken(authorization?: string): string {
    const [scheme, token] = authorization?.split(' ') ?? [];
    if (scheme !== 'Bearer' || !token) {
      throw new UnauthorizedException('A valid access token is required');
    }
    return token;
  }

  private verifyJwtLocally(token: string): AccessTokenPayload {
    if (!this.jwtService) {
      throw new UnauthorizedException('JWT service is not configured');
    }
    let payload: AccessTokenPayload;
    try {
      payload = this.jwtService.verify<AccessTokenPayload>(
        token,
        this.options?.jwtSecret ? { secret: this.options.jwtSecret } : undefined,
      );
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }

    const userId = payload.sub ?? payload.userId;
    if (payload.tokenType !== 'access' || !userId) {
      throw new UnauthorizedException('Access token claims are invalid');
    }
    return payload;
  }

  private toUserFromPayload(payload: AccessTokenPayload): AuthenticatedUser {
    const id = payload.sub ?? payload.userId ?? '';
    return {
      id,
      roleId: payload.roleId ?? '',
      email: payload.email,
      username: payload.username,
      name: payload.name,
      isSuperAdmin: Boolean(payload.isSuperAdmin),
      canManageStores: Boolean(payload.canManageStores),
      permissions: payload.permissions,
    };
  }

  private async verifyWithMicroservice(
    token: string,
    allowInactiveRole: boolean,
    mode: AuthVerificationMode,
    localPayload: AccessTokenPayload | null,
  ): Promise<AuthenticatedUser> {
    const cacheTtlMs = this.options?.cacheTtlMs ?? DEFAULT_CACHE_TTL_MS;
    const cacheKey = `${allowInactiveRole ? '1' : '0'}:${token}`;

    if (cacheTtlMs > 0) {
      const cached = this.verificationCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.user;
      }
      if (cached) {
        this.verificationCache.delete(cacheKey);
      }
    }

    if (!this.authClient) {
      if (
        mode === AuthVerificationMode.HYBRID &&
        this.options?.fallbackToStatelessOnRpcError &&
        localPayload
      ) {
        return this.toUserFromPayload(localPayload);
      }
      throw new UnauthorizedException('Auth microservice client is not configured');
    }

    const rpcTimeoutMs = this.options?.rpcTimeoutMs ?? DEFAULT_RPC_TIMEOUT_MS;
    try {
      const response = await firstValueFrom(
        this.authClient
          .send<VerifyTokenRpcResponse, VerifyTokenRpcRequest>(
            AUTH_PATTERNS.VERIFY_TOKEN,
            { token, allowInactiveRole },
          )
          .pipe(timeout(rpcTimeoutMs)),
      );

      if (!response?.valid || !response.user) {
        throw new UnauthorizedException(
          response?.reason ?? 'Invalid or revoked access token',
        );
      }

      if (cacheTtlMs > 0) {
        this.storeCache(cacheKey, response.user, cacheTtlMs, localPayload?.exp);
      }
      return response.user;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      this.logger.warn(
        `Auth microservice RPC check failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      if (
        mode === AuthVerificationMode.HYBRID &&
        this.options?.fallbackToStatelessOnRpcError &&
        localPayload
      ) {
        return this.toUserFromPayload(localPayload);
      }
      throw new UnauthorizedException('Authentication service unavailable');
    }
  }

  private storeCache(
    key: string,
    user: AuthenticatedUser,
    cacheTtlMs: number,
    tokenExpSeconds?: number,
  ) {
    if (this.verificationCache.size >= MAX_CACHE_ENTRIES) {
      const now = Date.now();
      for (const [k, v] of this.verificationCache) {
        if (v.expiresAt <= now) {
          this.verificationCache.delete(k);
        }
      }
      if (this.verificationCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = this.verificationCache.keys().next().value;
        if (oldestKey) {
          this.verificationCache.delete(oldestKey);
        }
      }
    }

    const now = Date.now();
    const expCapMs =
      typeof tokenExpSeconds === 'number'
        ? Math.max(0, tokenExpSeconds * 1000 - now)
        : cacheTtlMs;
    const ttl = Math.min(cacheTtlMs, expCapMs);
    if (ttl > 0) {
      this.verificationCache.set(key, {
        user,
        expiresAt: now + ttl,
      });
    }
  }
}
