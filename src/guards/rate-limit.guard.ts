import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request, Response } from 'express';
import { RATE_LIMIT_KEY } from '../constants/auth.constants';

export interface RateLimitOptions {
  limit: number;
  windowSeconds: number;
}

export const RateLimit = (options: RateLimitOptions) =>
  SetMetadata(RATE_LIMIT_KEY, options);

interface Bucket {
  count: number;
  resetAt: number;
}

const MAX_TRACKED_BUCKETS = 50_000;

@Injectable()
export class RateLimitGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>();

  constructor(private readonly reflector: Reflector) {
    const cleanup = setInterval(() => this.cleanup(), 60_000);
    cleanup.unref();
  }

  canActivate(context: ExecutionContext) {
    const options = this.reflector.getAllAndOverride<RateLimitOptions>(
      RATE_LIMIT_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!options) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const response = context.switchToHttp().getResponse<Response>();
    const route = `${request.method}:${request.route?.path ?? request.path}`;
    const keys = [`ip:${route}:${request.ip ?? 'unknown'}`];

    const body: unknown = request.body;
    if (body && typeof body === 'object' && 'email' in body) {
      const email = (body as { email: unknown }).email;
      if (typeof email === 'string' && email) {
        keys.push(`email:${route}:${email.trim().toLowerCase().slice(0, 254)}`);
      }
    }

    const now = Date.now();
    let retryAfterSeconds = 0;
    for (const key of keys) {
      const bucket = this.hit(key, options, now);
      if (bucket.count > options.limit) {
        retryAfterSeconds = Math.max(
          retryAfterSeconds,
          Math.ceil((bucket.resetAt - now) / 1000),
        );
      }
    }

    if (retryAfterSeconds > 0) {
      response.setHeader('Retry-After', String(retryAfterSeconds));
      throw new HttpException(
        'Too many requests. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    return true;
  }

  private hit(key: string, options: RateLimitOptions, now: number) {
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

  private cleanup() {
    const now = Date.now();
    for (const [key, bucket] of this.buckets) {
      if (bucket.resetAt <= now) {
        this.buckets.delete(key);
      }
    }
  }
}
