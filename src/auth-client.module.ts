import { DynamicModule, Global, Module, type Provider } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import {
  ClientProxyFactory,
  Transport,
  type ClientOptions,
} from '@nestjs/microservices';
import {
  AUTH_CLIENT_TOKEN,
  AUTH_MODULE_OPTIONS_TOKEN,
} from './constants/auth.constants';
import { LibAuthGuard } from './guards/lib-auth.guard';
import { RateLimitGuard } from './guards/rate-limit.guard';
import {
  AuthTransportType,
  AuthVerificationMode,
  type AuthClientModuleAsyncOptions,
  type AuthClientModuleOptions,
} from './types/auth.types';

function createClientProxy(options: AuthClientModuleOptions) {
  if (
    options.mode === AuthVerificationMode.STATELESS ||
    options.mode === AuthVerificationMode.LOCAL
  ) {
    return null;
  }

  const transport = options.transport ?? AuthTransportType.TCP;
  const clientConfig: ClientOptions =
    transport === AuthTransportType.REDIS
      ? {
          transport: Transport.REDIS,
          options: {
            host: options.redisHost ?? '127.0.0.1',
            port: options.redisPort ?? 6379,
            ...(options.redisPassword ? { password: options.redisPassword } : {}),
          },
        }
      : {
          transport: Transport.TCP,
          options: {
            host: options.tcpHost ?? '127.0.0.1',
            port: options.tcpPort ?? 4001,
          },
        };

  return ClientProxyFactory.create(clientConfig);
}

@Global()
@Module({})
export class AuthClientModule {
  static register(options: AuthClientModuleOptions): DynamicModule {
    const clientProvider: Provider = {
      provide: AUTH_CLIENT_TOKEN,
      useFactory: () => createClientProxy(options),
    };

    const optionsProvider: Provider = {
      provide: AUTH_MODULE_OPTIONS_TOKEN,
      useValue: options,
    };

    return {
      module: AuthClientModule,
      imports: [
        JwtModule.register({
          ...(options.jwtSecret ? { secret: options.jwtSecret } : {}),
        }),
      ],
      providers: [optionsProvider, clientProvider, LibAuthGuard, RateLimitGuard],
      exports: [
        AUTH_CLIENT_TOKEN,
        AUTH_MODULE_OPTIONS_TOKEN,
        JwtModule,
        LibAuthGuard,
        RateLimitGuard,
      ],
    };
  }

  static registerAsync(
    asyncOptions: AuthClientModuleAsyncOptions,
  ): DynamicModule {
    const optionsProvider: Provider = {
      provide: AUTH_MODULE_OPTIONS_TOKEN,
      useFactory: asyncOptions.useFactory,
      inject: asyncOptions.inject ?? [],
    };

    const clientProvider: Provider = {
      provide: AUTH_MODULE_OPTIONS_TOKEN + '_CLIENT_UNUSED',
      useFactory: () => null,
    };

    const rpcClientProvider: Provider = {
      provide: AUTH_CLIENT_TOKEN,
      useFactory: (options: AuthClientModuleOptions) =>
        createClientProxy(options),
      inject: [AUTH_MODULE_OPTIONS_TOKEN],
    };

    return {
      module: AuthClientModule,
      imports: [
        ...(asyncOptions.imports ?? []),
        JwtModule.registerAsync({
          useFactory: async (options: AuthClientModuleOptions) => ({
            ...(options.jwtSecret ? { secret: options.jwtSecret } : {}),
          }),
          inject: [AUTH_MODULE_OPTIONS_TOKEN],
        }),
      ],
      providers: [
        optionsProvider,
        clientProvider,
        rpcClientProvider,
        LibAuthGuard,
        RateLimitGuard,
      ],
      exports: [
        AUTH_CLIENT_TOKEN,
        AUTH_MODULE_OPTIONS_TOKEN,
        JwtModule,
        LibAuthGuard,
        RateLimitGuard,
      ],
    };
  }
}
