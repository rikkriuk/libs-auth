"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var LibsAuthModule_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.LibsAuthModule = exports.LIB_AUTH_MODELS = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const sequelize_1 = require("@nestjs/sequelize");
const auth_constants_1 = require("./constants/auth.constants");
const lib_auth_guard_1 = require("./guards/lib-auth.guard");
const rate_limit_guard_1 = require("./guards/rate-limit.guard");
const auth_challenge_entity_1 = require("./modules/auth/auth-challenge.entity");
const auth_controller_1 = require("./modules/auth/auth.controller");
const auth_entity_1 = require("./modules/auth/auth.entity");
const auth_service_1 = require("./modules/auth/auth.service");
const mail_service_1 = require("./modules/mail/mail.service");
const role_controller_1 = require("./modules/roles/role.controller");
const role_entity_1 = require("./modules/roles/role.entity");
const role_service_1 = require("./modules/roles/role.service");
const user_controller_1 = require("./modules/users/user.controller");
const user_entity_1 = require("./modules/users/user.entity");
const user_service_1 = require("./modules/users/user.service");
const auth_types_1 = require("./types/auth.types");
exports.LIB_AUTH_MODELS = [role_entity_1.Role, user_entity_1.User, auth_entity_1.Authentication, auth_challenge_entity_1.AuthChallenge];
const MIN_PRODUCTION_JWT_SECRET_LENGTH = 32;
function validateJwtSecret(secret) {
    if (process.env.NODE_ENV === 'production' &&
        secret.length < MIN_PRODUCTION_JWT_SECRET_LENGTH) {
        throw new Error(`JWT_SECRET must be at least ${MIN_PRODUCTION_JWT_SECRET_LENGTH} characters in production.`);
    }
}
let LibsAuthModule = LibsAuthModule_1 = class LibsAuthModule {
    static forRoot(options) {
        return this.forRootAsync({
            useFactory: () => options,
        });
    }
    static forRootAsync(asyncOptions) {
        const optionsProvider = {
            provide: auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN,
            useFactory: async (...args) => {
                const opts = await asyncOptions.useFactory(...args);
                validateJwtSecret(opts.jwtSecret);
                return opts;
            },
            inject: asyncOptions.inject ?? [],
        };
        const guardClientOptionsProvider = {
            provide: auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN,
            useFactory: (opts) => ({
                mode: auth_types_1.AuthVerificationMode.LOCAL,
                jwtSecret: opts.jwtSecret,
            }),
            inject: [auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN],
        };
        return {
            module: LibsAuthModule_1,
            imports: [
                ...(asyncOptions.imports ?? []),
                sequelize_1.SequelizeModule.forFeature(exports.LIB_AUTH_MODELS),
                jwt_1.JwtModule.registerAsync({
                    useFactory: (opts) => ({
                        secret: opts.jwtSecret,
                        signOptions: {
                            expiresIn: opts.accessTokenExpiresInSecond ?? 900,
                        },
                    }),
                    inject: [auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN],
                }),
            ],
            controllers: [auth_controller_1.AuthController, role_controller_1.RoleController, user_controller_1.UserController],
            providers: [
                optionsProvider,
                guardClientOptionsProvider,
                mail_service_1.MailService,
                role_service_1.RoleService,
                user_service_1.UserService,
                auth_service_1.AuthService,
                {
                    provide: auth_constants_1.LOCAL_AUTH_VERIFIER_TOKEN,
                    useExisting: auth_service_1.AuthService,
                },
                lib_auth_guard_1.LibAuthGuard,
                rate_limit_guard_1.RateLimitGuard,
            ],
            exports: [
                auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN,
                auth_constants_1.AUTH_MODULE_OPTIONS_TOKEN,
                auth_constants_1.LOCAL_AUTH_VERIFIER_TOKEN,
                jwt_1.JwtModule,
                sequelize_1.SequelizeModule,
                auth_service_1.AuthService,
                user_service_1.UserService,
                role_service_1.RoleService,
                mail_service_1.MailService,
                lib_auth_guard_1.LibAuthGuard,
                rate_limit_guard_1.RateLimitGuard,
            ],
        };
    }
};
exports.LibsAuthModule = LibsAuthModule;
exports.LibsAuthModule = LibsAuthModule = LibsAuthModule_1 = __decorate([
    (0, common_1.Global)(),
    (0, common_1.Module)({})
], LibsAuthModule);
//# sourceMappingURL=libs-auth.module.js.map