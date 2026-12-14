import { DynamicModule, Global, Module, type Provider } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SequelizeModule } from '@nestjs/sequelize';
import {
  AUTH_MODULE_OPTIONS_TOKEN,
  LIBS_AUTH_OPTIONS_TOKEN,
  LOCAL_AUTH_VERIFIER_TOKEN,
} from './constants/auth.constants';
import { LibAuthGuard } from './guards/lib-auth.guard';
import { RateLimitGuard } from './guards/rate-limit.guard';
import { AuthChallenge } from './modules/auth/auth-challenge.entity';
import { AuthController } from './modules/auth/auth.controller';
import { Authentication } from './modules/auth/auth.entity';
import { AuthService } from './modules/auth/auth.service';
import { MailService } from './modules/mail/mail.service';
import { RoleController } from './modules/roles/role.controller';
import { Role } from './modules/roles/role.entity';
import { RoleService } from './modules/roles/role.service';
import { UserController } from './modules/users/user.controller';
import { User } from './modules/users/user.entity';
import { UserService } from './modules/users/user.service';
import {
  AuthVerificationMode,
  type AuthClientModuleOptions,
  type LibsAuthModuleAsyncOptions,
  type LibsAuthModuleOptions,
} from './types/auth.types';

export const LIB_AUTH_MODELS = [Role, User, Authentication, AuthChallenge];

const MIN_PRODUCTION_JWT_SECRET_LENGTH = 32;

function validateJwtSecret(secret: string) {
  if (
    process.env.NODE_ENV === 'production' &&
    secret.length < MIN_PRODUCTION_JWT_SECRET_LENGTH
  ) {
    throw new Error(
      `JWT_SECRET must be at least ${MIN_PRODUCTION_JWT_SECRET_LENGTH} characters in production.`,
    );
  }
}

@Global()
@Module({})
export class LibsAuthModule {
  static forRoot(options: LibsAuthModuleOptions): DynamicModule {
    return this.forRootAsync({
      useFactory: () => options,
    });
  }

  static forRootAsync(
    asyncOptions: LibsAuthModuleAsyncOptions,
  ): DynamicModule {
    const optionsProvider: Provider = {
      provide: LIBS_AUTH_OPTIONS_TOKEN,
      useFactory: async (...args: any[]) => {
        const opts = await asyncOptions.useFactory(...args);
        validateJwtSecret(opts.jwtSecret);
        return opts;
      },
      inject: asyncOptions.inject ?? [],
    };

    const guardClientOptionsProvider: Provider = {
      provide: AUTH_MODULE_OPTIONS_TOKEN,
      useFactory: (opts: LibsAuthModuleOptions): AuthClientModuleOptions => ({
        mode: AuthVerificationMode.LOCAL,
        jwtSecret: opts.jwtSecret,
      }),
      inject: [LIBS_AUTH_OPTIONS_TOKEN],
    };

    return {
      module: LibsAuthModule,
      imports: [
        ...(asyncOptions.imports ?? []),
        SequelizeModule.forFeature(LIB_AUTH_MODELS),
        JwtModule.registerAsync({
          useFactory: (opts: LibsAuthModuleOptions) => ({
            secret: opts.jwtSecret,
            signOptions: {
              expiresIn: opts.accessTokenExpiresInSecond ?? 900,
            },
          }),
          inject: [LIBS_AUTH_OPTIONS_TOKEN],
        }),
      ],
      controllers: [AuthController, RoleController, UserController],
      providers: [
        optionsProvider,
        guardClientOptionsProvider,
        MailService,
        RoleService,
        UserService,
        AuthService,
        {
          provide: LOCAL_AUTH_VERIFIER_TOKEN,
          useExisting: AuthService,
        },
        LibAuthGuard,
        RateLimitGuard,
      ],
      exports: [
        LIBS_AUTH_OPTIONS_TOKEN,
        AUTH_MODULE_OPTIONS_TOKEN,
        LOCAL_AUTH_VERIFIER_TOKEN,
        JwtModule,
        SequelizeModule,
        AuthService,
        UserService,
        RoleService,
        MailService,
        LibAuthGuard,
        RateLimitGuard,
      ],
    };
  }
}
