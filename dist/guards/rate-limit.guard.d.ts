import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
export interface RateLimitOptions {
    limit: number;
    windowSeconds: number;
}
export declare const RateLimit: (options: RateLimitOptions) => import("@nestjs/common").CustomDecorator<string>;
export declare class RateLimitGuard implements CanActivate {
    private readonly reflector;
    private readonly buckets;
    constructor(reflector: Reflector);
    canActivate(context: ExecutionContext): boolean;
    private hit;
    private cleanup;
}
