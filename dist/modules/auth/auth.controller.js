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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const swagger_1 = require("@nestjs/swagger");
const current_user_decorator_1 = require("../../decorators/current-user.decorator");
const public_decorator_1 = require("../../decorators/public.decorator");
const require_permission_decorator_1 = require("../../decorators/require-permission.decorator");
const lib_auth_guard_1 = require("../../guards/lib-auth.guard");
const rate_limit_guard_1 = require("../../guards/rate-limit.guard");
const auth_contract_1 = require("./auth.contract");
const auth_service_1 = require("./auth.service");
const LOGIN_RATE_LIMIT = { limit: 20, windowSeconds: 300 };
let AuthController = class AuthController {
    authService;
    constructor(authService) {
        this.authService = authService;
    }
    health() {
        return {
            status: 'ok',
            module: '@rikkriuk/libs-auth',
            timestamp: new Date().toISOString(),
        };
    }
    loginUser(data) {
        return this.authService.loginUser(data.email, data.password);
    }
    signInUser(data) {
        return this.authService.loginUser(data.email, data.password);
    }
    loginCmsUser(data) {
        return this.authService.loginCmsUser(data.email, data.password);
    }
    registerCustomer(data) {
        return this.authService.registerCustomer(data);
    }
    verifyEmail(data) {
        return this.authService.verifyEmail(data.email, data.code);
    }
    resendEmailVerification(data) {
        return this.authService.resendEmailVerification(data.email);
    }
    forgotPassword(data) {
        return this.authService.forgotPassword(data.email);
    }
    resetPassword(data) {
        return this.authService.resetPassword(data.resetToken, data.newPassword);
    }
    refreshToken(data) {
        return this.authService.refreshToken(data.refreshToken);
    }
    refreshCmsToken(data) {
        return this.authService.refreshToken(data.refreshToken, 'LOGIN_CMS');
    }
    getMe(user) {
        return user;
    }
    getProfile(user) {
        return this.authService.getProfile(user.id);
    }
    updateProfile(user, data) {
        return this.authService.updateProfile(user.id, data);
    }
    changePassword(user, data) {
        return this.authService.changePassword(user.id, data);
    }
    deleteAccount(user, data) {
        return this.authService.deleteAccount(user.id, data.password);
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Get)('health'),
    (0, public_decorator_1.Public)(),
    (0, swagger_1.ApiOperation)({ summary: 'Health check for libs-auth module' }),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "health", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('login'),
    (0, rate_limit_guard_1.RateLimit)(LOGIN_RATE_LIMIT),
    (0, swagger_1.ApiOperation)({ summary: 'Login user with email and password' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.LoginUserDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "loginUser", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('signin'),
    (0, rate_limit_guard_1.RateLimit)(LOGIN_RATE_LIMIT),
    (0, swagger_1.ApiOperation)({ summary: 'Sign in alias' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.LoginUserDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "signInUser", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('cms/login'),
    (0, rate_limit_guard_1.RateLimit)(LOGIN_RATE_LIMIT),
    (0, swagger_1.ApiOperation)({
        summary: 'Login CMS/Admin user requiring AUTH.LOGIN_CMS permission',
    }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.LoginUserDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "loginCmsUser", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('register'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 10, windowSeconds: 3600 }),
    (0, swagger_1.ApiOperation)({ summary: 'Register user and send 6-digit OTP email' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.RegisterUserDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "registerCustomer", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('verify-email'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 20, windowSeconds: 600 }),
    (0, swagger_1.ApiOperation)({ summary: 'Verify user email address with OTP code' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.VerifyEmailDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "verifyEmail", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('resend-otp'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 5, windowSeconds: 600 }),
    (0, swagger_1.ApiOperation)({ summary: 'Resend email verification OTP code' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.ResendEmailVerificationDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "resendEmailVerification", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('forgot-password'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 5, windowSeconds: 900 }),
    (0, swagger_1.ApiOperation)({ summary: 'Request password reset link/token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.ForgotPasswordDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "forgotPassword", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('reset-password'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 10, windowSeconds: 900 }),
    (0, swagger_1.ApiOperation)({ summary: 'Reset password using token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.ResetPasswordDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "resetPassword", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('refresh-token'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 60, windowSeconds: 60 }),
    (0, swagger_1.ApiOperation)({ summary: 'Refresh JWT access token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.RefreshTokenDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "refreshToken", null);
__decorate([
    (0, public_decorator_1.Public)(),
    (0, common_1.Post)('cms/refresh-token'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 60, windowSeconds: 60 }),
    (0, swagger_1.ApiOperation)({ summary: 'Refresh CMS JWT access token' }),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_contract_1.RefreshTokenDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "refreshCmsToken", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, common_1.UseGuards)(lib_auth_guard_1.LibAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get authenticated user claims' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "getMe", null);
__decorate([
    (0, common_1.Get)('profile'),
    (0, common_1.UseGuards)(lib_auth_guard_1.LibAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Get authenticated user profile' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "getProfile", null);
__decorate([
    (0, common_1.Patch)('profile'),
    (0, common_1.UseGuards)(lib_auth_guard_1.LibAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Update user profile' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, auth_contract_1.UpdateProfileDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "updateProfile", null);
__decorate([
    (0, common_1.Post)('change-password'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 10, windowSeconds: 900 }),
    (0, common_1.UseGuards)(lib_auth_guard_1.LibAuthGuard),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Change user password and issue fresh tokens' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, auth_contract_1.ChangePasswordDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "changePassword", null);
__decorate([
    (0, common_1.Post)('delete-account'),
    (0, rate_limit_guard_1.RateLimit)({ limit: 10, windowSeconds: 900 }),
    (0, common_1.UseGuards)(lib_auth_guard_1.LibAuthGuard),
    (0, require_permission_decorator_1.AllowInactiveRole)(),
    (0, swagger_1.ApiBearerAuth)(),
    (0, swagger_1.ApiOperation)({ summary: 'Delete authenticated account' }),
    __param(0, (0, current_user_decorator_1.CurrentUser)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, auth_contract_1.DeleteAccountDto]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "deleteAccount", null);
exports.AuthController = AuthController = __decorate([
    (0, swagger_1.ApiTags)('Auth'),
    (0, common_1.UseGuards)(rate_limit_guard_1.RateLimitGuard),
    (0, common_1.Controller)('v1/auth'),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
//# sourceMappingURL=auth.controller.js.map