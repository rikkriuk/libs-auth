"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var AuthClientModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthClientModule = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const microservices_1 = require("@nestjs/microservices");
const auth_constants_1 = require("./constants/auth.constants");
const lib_auth_guard_1 = require("./guards/lib-auth.guard");
const rate_limit_guard_1 = require("./guards/rate-limit.guard");
const auth_types_1 = require("./types/auth.types");
function createClientProxy(options) {
    if (options.mode === auth_types_1.AuthVerificationMode.STATELESS ||
        options.mode === auth_types_1.AuthVerificationMode.LOCAL) {
        return null;
    }
    const transport = options.transport ?? auth_types_1.AuthTransportType.TCP;
    const clientConfig = transport === auth_types_1.AuthTransportType.REDIS
        ? {
            transport: microservices_1.Transport.REDIS,
            options: {
                host: options.redisHost ?? '127.0.0.1',
                port: options.redisPort ?? 6379,
                ...(options.redisPassword ? { password: options.redisPassword } : {}),
            },
        }
        : {
            transport: microservices_1.Transport.TCP,
            options: {
                host: options.tcpHost ?? '127.0.0.1',
                port: options.tcpPort ?? 4001,
            },
        };
    return microservices_1.ClientProxyFactory.create(clientConfig);
}
let AuthClientModule = AuthClientModule_1 = class AuthClientModule {
    static register(options) {
        const clientProvider = {
            provide: auth_constants_1.AUTH_CLIENT_TOKEN,
            useFactory: () => createClientProxy(options),
        };
        const optionsProvider = {
            provide: auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN,
            useValue: options,
        };
        return {
            module: AuthClientModule_1,
            imports: [
                jwt_1.JwtModule.register({
                    ...(options.jwtSecret ? { secret: options.jwtSecret } : {}),
                }),
            ],
            providers: [optionsProvider, clientProvider, lib_auth_guard_1.LibAuthGuard, rate_limit_guard_1.RateLimitGuard],
            exports: [
                auth_constants_1.AUTH_CLIENT_TOKEN,
                auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN,
                jwt_1.JwtModule,
                lib_auth_guard_1.LibAuthGuard,
                rate_limit_guard_1.RateLimitGuard,
            ],
        };
    }
    static registerAsync(asyncOptions) {
        const optionsProvider = {
            provide: auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN,
            useFactory: asyncOptions.useFactory,
            inject: asyncOptions.inject ?? [],
        };
        const clientProvider = {
            provide: auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN + '_CLIENT_UNUSED',
            useFactory: () => null,
        };
        const rpcClientProvider = {
            provide: auth_constants_1.AUTH_CLIENT_TOKEN,
            useFactory: (options) => createClientProxy(options),
            inject: [auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN],
        };
        return {
            module: AuthClientModule_1,
            imports: [
                ...(asyncOptions.imports ?? []),
                jwt_1.JwtModule.registerAsync({
                    useFactory: async (options) => ({
                        ...(options.jwtSecret ? { secret: options.jwtSecret } : {}),
                    }),
                    inject: [auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN],
                }),
            ],
            providers: [
                optionsProvider,
                clientProvider,
                rpcClientProvider,
                lib_auth_guard_1.LibAuthGuard,
                rate_limit_guard_1.RateLimitGuard,
            ],
            exports: [
                auth_constants_1.AUTH_CLIENT_TOKEN,
                auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN,
                jwt_1.JwtModule,
                lib_auth_guard_1.LibAuthGuard,
                rate_limit_guard_1.RateLimitGuard,
            ],
        };
    }
};
exports.AuthClientModule = AuthClientModule;
exports.AuthClientModule = AuthClientModule = AuthClientModule_1 = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({})
], AuthClientModule);
//# sourceMappingURL=auth-client.module.js.map