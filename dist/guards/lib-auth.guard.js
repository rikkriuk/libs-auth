"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var LibAuthGuard_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LibAuthGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const jwt_1 = require("@nestjs/jwt");
const microservices_1 = require("@nestjs/microservices");
const rxjs_1 = require("rxjs");
const auth_constants_1 = require("../constants/auth.constants");
const permission_helper_1 = require("../helpers/permission.helper");
const auth_types_1 = require("../types/auth.types");
const MAX_CACHE_ENTRIES = 5_000;
const DEFAULT_RPC_TIMEOUT_MS = 3_000;
const DEFAULT_CACHE_TTL_MS = 15_000;
let LibAuthGuard = LibAuthGuard_1 = class LibAuthGuard {
    reflector;
    jwtService;
    authClient;
    options;
    localVerifier;
    logger = new common_1.Logger(LibAuthGuard_1.name);
    verificationCache = new Map();
    constructor(reflector, jwtService, authClient, options = {}, localVerifier) {
        this.reflector = reflector;
        this.jwtService = jwtService;
        this.authClient = authClient;
        this.options = options;
        this.localVerifier = localVerifier;
    }
    async canActivate(context) {
        const handlerTargets = [context.getHandler(), context.getClass()];
        const isPublic = this.reflector.getAllAndOverride(auth_constants_1.IS_PUBLIC_KEY, handlerTargets);
        if (isPublic) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const token = this.extractBearerToken(request.headers.authorization);
        const allowInactiveRole = this.reflector.getAllAndOverride(auth_constants_1.ALLOW_INACTIVE_ROLE_KEY, handlerTargets) ?? false;
        const mode = this.options?.mode ?? auth_types_1.AuthVerificationMode.HYBRID;
        let localPayload = null;
        if (mode !== auth_types_1.AuthVerificationMode.REMOTE) {
            localPayload = this.verifyJwtLocally(token);
        }
        let user;
        if (this.localVerifier) {
            const response = await this.localVerifier.verifyToken(token, allowInactiveRole);
            if (!response.valid || !response.user) {
                throw new common_1.UnauthorizedException(response.reason ?? 'Invalid or revoked access token');
            }
            user = response.user;
        }
        else if (mode === auth_types_1.AuthVerificationMode.STATELESS) {
            if (!localPayload) {
                throw new common_1.UnauthorizedException('Access token verification unavailable');
            }
            user = this.toUserFromPayload(localPayload);
        }
        else {
            user = await this.verifyWithMicroservice(token, allowInactiveRole, mode, localPayload);
        }
        const requiredPermission = this.reflector.getAllAndOverride(auth_constants_1.REQUIRED_PERMISSION_KEY, handlerTargets);
        if (requiredPermission &&
            !(0, permission_helper_1.hasPermission)(user.permissions, requiredPermission)) {
            throw new common_1.ForbiddenException('Access is not allowed');
        }
        const anyRequiredPermissions = this.reflector.getAllAndOverride(auth_constants_1.ANY_REQUIRED_PERMISSION_KEY, handlerTargets);
        if (anyRequiredPermissions &&
            anyRequiredPermissions.length > 0 &&
            !(0, permission_helper_1.hasAnyPermission)(user.permissions, anyRequiredPermissions)) {
            throw new common_1.ForbiddenException('Access is not allowed');
        }
        request.currentUser = user;
        return true;
    }
    extractBearerToken(authorization) {
        const [scheme, token] = authorization?.split(' ') ?? [];
        if (scheme !== 'Bearer' || !token) {
            throw new common_1.UnauthorizedException('A valid access token is required');
        }
        return token;
    }
    verifyJwtLocally(token) {
        if (!this.jwtService) {
            throw new common_1.UnauthorizedException('JWT service is not configured');
        }
        let payload;
        try {
            payload = this.jwtService.verify(token, this.options?.jwtSecret ? { secret: this.options.jwtSecret } : undefined);
        }
        catch {
            throw new common_1.UnauthorizedException('Invalid or expired access token');
        }
        const userId = payload.sub ?? payload.userId;
        if (payload.tokenType !== 'access' || !userId) {
            throw new common_1.UnauthorizedException('Access token claims are invalid');
        }
        return payload;
    }
    toUserFromPayload(payload) {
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
    async verifyWithMicroservice(token, allowInactiveRole, mode, localPayload) {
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
            if (mode === auth_types_1.AuthVerificationMode.HYBRID &&
                this.options?.fallbackToStatelessOnRpcError &&
                localPayload) {
                return this.toUserFromPayload(localPayload);
            }
            throw new common_1.UnauthorizedException('Auth microservice client is not configured');
        }
        const rpcTimeoutMs = this.options?.rpcTimeoutMs ?? DEFAULT_RPC_TIMEOUT_MS;
        try {
            const response = await (0, rxjs_1.firstValueFrom)(this.authClient
                .send(auth_constants_1.AUTH_PATTERNS.VERIFY_TOKEN, { token, allowInactiveRole })
                .pipe((0, rxjs_1.timeout)(rpcTimeoutMs)));
            if (!response?.valid || !response.user) {
                throw new common_1.UnauthorizedException(response?.reason ?? 'Invalid or revoked access token');
            }
            if (cacheTtlMs > 0) {
                this.storeCache(cacheKey, response.user, cacheTtlMs, localPayload?.exp);
            }
            return response.user;
        }
        catch (error) {
            if (error instanceof common_1.UnauthorizedException) {
                throw error;
            }
            this.logger.warn(`Auth microservice RPC check failed: ${error instanceof Error ? error.message : String(error)}`);
            if (mode === auth_types_1.AuthVerificationMode.HYBRID &&
                this.options?.fallbackToStatelessOnRpcError &&
                localPayload) {
                return this.toUserFromPayload(localPayload);
            }
            throw new common_1.UnauthorizedException('Authentication service unavailable');
        }
    }
    storeCache(key, user, cacheTtlMs, tokenExpSeconds) {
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
        const expCapMs = typeof tokenExpSeconds === 'number'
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
};
exports.LibAuthGuard = LibAuthGuard;
exports.LibAuthGuard = LibAuthGuard = LibAuthGuard_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(1, (0, common_1.Optional)()),
    __param(2, (0, common_1.Optional)()),
    __param(2, (0, common_1.Inject)(auth_constants_1.AUTH_CLIENT_TOKEN)),
    __param(3, (0, common_1.Optional)()),
    __param(3, (0, common_1.Inject)(auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN)),
    __param(4, (0, common_1.Optional)()),
    __param(4, (0, common_1.Inject)(auth_constants_1.LOCAL_AUTH_VERIFIER_TOKEN)),
    __metadata("design:paramtypes", [core_1.Reflector,
        jwt_1.JwtService,
        microservices_1.ClientProxy, Object, Object])
], LibAuthGuard);
//# sourceMappingURL=lib-auth.guard.js.map