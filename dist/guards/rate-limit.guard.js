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
Object.defineProperty(exports, "__esModule", { value: true });
exports.RateLimitGuard = exports.RateLimit = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const auth_constants_1 = require("../constants/auth.constants");
const RateLimit = (options) => (0, common_1.SetMetadata)(auth_constants_1.RATE_LIMIT_KEY, options);
exports.RateLimit = RateLimit;
const MAX_TRACKED_BUCKETS = 50_000;
let RateLimitGuard = class RateLimitGuard {
    reflector;
    buckets = new Map();
    constructor(reflector) {
        this.reflector = reflector;
        const cleanup = setInterval(() => this.cleanup(), 60_000);
        cleanup.unref();
    }
    canActivate(context) {
        const options = this.reflector.getAllAndOverride(auth_constants_1.RATE_LIMIT_KEY, [context.getHandler(), context.getClass()]);
        if (!options) {
            return true;
        }
        const request = context.switchToHttp().getRequest();
        const response = context.switchToHttp().getResponse();
        const route = `${request.method}:${request.route?.path ?? request.path}`;
        const keys = [`ip:${route}:${request.ip ?? 'unknown'}`];
        const body = request.body;
        if (body && typeof body === 'object' && 'email' in body) {
            const email = body.email;
            if (typeof email === 'string' && email) {
                keys.push(`email:${route}:${email.trim().toLowerCase().slice(0, 254)}`);
            }
        }
        const now = Date.now();
        let retryAfterSeconds = 0;
        for (const key of keys) {
            const bucket = this.hit(key, options, now);
            if (bucket.count > options.limit) {
                retryAfterSeconds = Math.max(retryAfterSeconds, Math.ceil((bucket.resetAt - now) / 1000));
            }
        }
        if (retryAfterSeconds > 0) {
            response.setHeader('Retry-After', String(retryAfterSeconds));
            throw new common_1.HttpException('Too many requests. Please try again later.', common_1.HttpStatus.TOO_MANY_REQUESTS);
        }
        return true;
    }
    hit(key, options, now) {
        const existing = this.buckets.get(key);
        if (existing && existing.resetAt > now) {
            existing.count += 1;
            return existing;
        }
        if (this.buckets.size >= MAX_TRACKED_BUCKETS) {
            this.cleanup();
        }
        const bucket = { count: 1, resetAt: now + options.windowSeconds * 1000 };
        this.buckets.set(key, bucket);
        return bucket;
    }
    cleanup() {
        const now = Date.now();
        for (const [key, bucket] of this.buckets) {
            if (bucket.resetAt <= now) {
                this.buckets.delete(key);
            }
        }
    }
};
exports.RateLimitGuard = RateLimitGuard;
exports.RateLimitGuard = RateLimitGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector])
], RateLimitGuard);
//# sourceMappingURL=rate-limit.guard.js.map