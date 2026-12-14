import { CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { ClientProxy } from '@nestjs/microservices';
import { type AuthClientModuleOptions, type TokenVerifier } from '../types/auth.types';
export declare class LibAuthGuard implements CanActivate {
    private readonly reflector;
    private readonly jwtService?;
    private readonly authClient?;
    private readonly options;
    private readonly localVerifier?;
    private readonly logger;
    private readonly verificationCache;
    constructor(reflector: Reflector, jwtService?: JwtService | undefined, authClient?: ClientProxy | undefined, options?: AuthClientModuleOptions, localVerifier?: TokenVerifier | undefined);
    canActivate(context: ExecutionContext): Promise<boolean>;
    private extractBearerToken;
    private verifyJwtLocally;
    private toUserFromPayload;
    private verifyWithMicroservice;
    private storeCache;
}
