import { DynamicModule } from '@nestjs/common';
import { AuthChallenge } from './modules/auth/auth-challenge.entity';
import { Authentication } from './modules/auth/auth.entity';
import { Role } from './modules/roles/role.entity';
import { User } from './modules/users/user.entity';
import { type LibsAuthModuleAsyncOptions, type LibsAuthModuleOptions } from './types/auth.types';
export declare const LIB_AUTH_MODELS: (typeof Authentication | typeof User | typeof Role | typeof AuthChallenge)[];
export declare class LibsAuthModule {
    static forRoot(options: LibsAuthModuleOptions): DynamicModule;
    static forRootAsync(asyncOptions: LibsAuthModuleAsyncOptions): DynamicModule;
}
