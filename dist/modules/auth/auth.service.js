"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var AuthService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const jwt_1 = require("@nestjs/jwt");
const sequelize_1 = require("@nestjs/sequelize");
const bcrypt = __importStar(require("bcrypt"));
const crypto = __importStar(require("node:crypto"));
const sequelize_2 = require("sequelize");
const auth_constants_1 = require("../../constants/auth.constants");
const permission_helper_1 = require("../../helpers/permission.helper");
const mail_service_1 = require("../mail/mail.service");
const role_entity_1 = require("../roles/role.entity");
const role_permissions_1 = require("../roles/role.permissions");
const user_entity_1 = require("../users/user.entity");
const user_service_1 = require("../users/user.service");
const auth_challenge_entity_1 = require("./auth-challenge.entity");
const auth_entity_1 = require("./auth.entity");
const EMAIL_OTP_TTL_MS = 10 * 60 * 1000;
const EMAIL_OTP_RESEND_DELAY_MS = 60 * 1000;
const EMAIL_OTP_MAX_ATTEMPTS = 5;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('rikkriuk-dummy-password-guard', 10);
const toSafeUser = (user) => ({
    id: user.id,
    email: user.email,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    roleId: user.roleId,
    status: user.status,
});
let AuthService = AuthService_1 = class AuthService {
    userModel;
    authModel;
    roleModel;
    challengeModel;
    mailService;
    userService;
    jwtService;
    options;
    logger = new common_1.Logger(AuthService_1.name);
    constructor(userModel, authModel, roleModel, challengeModel, mailService, userService, jwtService, options) {
        this.userModel = userModel;
        this.authModel = authModel;
        this.roleModel = roleModel;
        this.challengeModel = challengeModel;
        this.mailService = mailService;
        this.userService = userService;
        this.jwtService = jwtService;
        this.options = options;
    }
    async verifyToken(token, allowInactiveRole = false) {
        let payload;
        try {
            payload = this.jwtService.verify(token, this.options?.jwtSecret ? { secret: this.options.jwtSecret } : undefined);
        }
        catch {
            return { valid: false, reason: 'Invalid or expired access token' };
        }
        const userId = payload.sub ?? payload.userId;
        if (payload.tokenType !== 'access' || !userId) {
            return { valid: false, reason: 'Access token claims are invalid' };
        }
        return this.resolveActiveAuthContext(userId, allowInactiveRole, payload.iat);
    }
    async getAuthenticatedUser(userId, allowInactiveRole = false) {
        const check = await this.resolveActiveAuthContext(userId, allowInactiveRole);
        return check.valid && check.user ? check.user : null;
    }
    async checkUserPermission(userId, resource, action) {
        const user = await this.getAuthenticatedUser(userId, false);
        if (!user) {
            return { allowed: false };
        }
        return {
            allowed: (0, permission_helper_1.hasPermission)(user.permissions, { resource, action }),
        };
    }
    async loginUser(email, password) {
        return this.authenticateUser(email, password);
    }
    async loginCmsUser(email, password) {
        return this.authenticateUser(email, password, 'LOGIN_CMS');
    }
    async registerCustomer(input) {
        const email = input.email.trim().toLowerCase();
        const firstName = input.firstName.trim();
        const lastName = input.lastName?.trim() ?? '';
        const existingUser = await this.userService.findByEmail(email);
        if (existingUser) {
            const authentication = await this.authModel.findOne({
                where: { userId: existingUser.id },
            });
            if (!authentication || authentication.verifiedAt) {
                await this.sendAccountExistsNotice(email);
                return { verificationRequired: true, email };
            }
            if (!(await bcrypt.compare(input.password, authentication.passwordHash))) {
                return { verificationRequired: true, email };
            }
            await this.issueEmailVerification(existingUser, true);
            return { verificationRequired: true, email };
        }
        const defaultRole = await this.roleModel.findOne({
            where: { id: role_permissions_1.ROLE_USER_ID, status: 'ACTIVE' },
        });
        if (!defaultRole) {
            throw new common_1.HttpException('Default user role is not configured', common_1.HttpStatus.INTERNAL_SERVER_ERROR);
        }
        const passwordHash = await bcrypt.hash(input.password, 10);
        const code = this.generateEmailVerificationCode();
        const sequelize = this.requireSequelize();
        const transaction = await sequelize.transaction();
        let user;
        try {
            user = await this.userModel.create({
                username: email,
                email,
                firstName,
                lastName: lastName || null,
                roleId: defaultRole.id,
                status: 'ACTIVE',
            }, { transaction });
            await this.authModel.create({
                userId: user.id,
                method: 'email-password',
                passwordHash,
                isPasswordExpired: false,
                verifiedAt: null,
                blockedAt: null,
                resetTokenHash: null,
                resetTokenExpiresAt: null,
            }, { transaction });
            await this.createEmailVerificationChallenge(user.id, code, transaction);
            await transaction.commit();
        }
        catch (error) {
            await transaction.rollback();
            if (error instanceof sequelize_2.UniqueConstraintError) {
                return { verificationRequired: true, email };
            }
            throw error;
        }
        await this.sendVerificationCode(email, code);
        return { verificationRequired: true, email };
    }
    async verifyEmail(emailInput, code) {
        const email = emailInput.trim().toLowerCase();
        const sequelize = this.requireSequelize();
        const result = await sequelize.transaction(async (transaction) => {
            const user = await this.userModel.findOne({
                where: { email },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            const authentication = user
                ? await this.authModel.findOne({
                    where: { userId: user.id },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                })
                : null;
            const challenge = user
                ? await this.challengeModel.findOne({
                    where: {
                        userId: user.id,
                        type: auth_challenge_entity_1.AuthChallengeType.EmailVerification,
                        consumedAt: null,
                    },
                    order: [['createdAt', 'DESC']],
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                })
                : null;
            if (!user ||
                !authentication ||
                authentication.verifiedAt ||
                !challenge) {
                return { verified: false };
            }
            const now = new Date();
            if (challenge.expiresAt <= now ||
                challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
                return { verified: false };
            }
            const expectedHash = this.hashEmailVerificationCode(user.id, code);
            const storedHash = Buffer.from(challenge.codeHash, 'hex');
            const candidateHash = Buffer.from(expectedHash, 'hex');
            const matches = storedHash.length === candidateHash.length &&
                crypto.timingSafeEqual(storedHash, candidateHash);
            if (!matches) {
                challenge.attempts += 1;
                if (challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS) {
                    challenge.consumedAt = now;
                }
                await challenge.save({ transaction });
                return { verified: false };
            }
            challenge.consumedAt = now;
            authentication.verifiedAt = now;
            user.status = 'ACTIVE';
            await Promise.all([
                challenge.save({ transaction }),
                authentication.save({ transaction }),
                user.save({ transaction }),
            ]);
            return { verified: true, user };
        });
        if (!result.verified || !result.user) {
            throw new common_1.HttpException('Invalid or expired email verification code', common_1.HttpStatus.BAD_REQUEST);
        }
        const role = await this.roleModel.findByPk(result.user.roleId);
        return {
            ...this.createTokens(result.user, role),
            user: toSafeUser(result.user),
        };
    }
    async resendEmailVerification(emailInput) {
        const email = emailInput.trim().toLowerCase();
        const user = await this.userService.findByEmail(email);
        const authentication = user
            ? await this.authModel.findOne({ where: { userId: user.id } })
            : null;
        if (!user || !authentication || authentication.verifiedAt) {
            return {
                message: 'If the account can be verified, a code has been sent.',
            };
        }
        await this.issueEmailVerification(user, true);
        return {
            message: 'If the account can be verified, a code has been sent.',
        };
    }
    async forgotPassword(email) {
        const normalizedEmail = email.trim().toLowerCase();
        const user = await this.userService.findByEmail(normalizedEmail);
        if (!user) {
            return {
                message: 'If the account exists, a password reset link has been sent.',
            };
        }
        const auth = await this.authModel.findOne({
            where: { userId: user.id },
        });
        if (!auth || auth.method !== 'email-password') {
            return {
                message: 'If the account exists, a password reset link has been sent.',
            };
        }
        const token = crypto.randomBytes(32).toString('hex');
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        auth.resetTokenHash = tokenHash;
        auth.resetTokenExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await auth.save();
        try {
            await this.mailService.sendResetPasswordEmail(normalizedEmail, token);
        }
        catch (error) {
            this.logger.error('Failed to deliver password reset link.', error instanceof Error ? error.stack : String(error));
            throw new common_1.ServiceUnavailableException('Password reset email could not be delivered.');
        }
        return {
            message: 'If the account exists, a password reset link has been sent.',
        };
    }
    async resetPassword(token, newPassword) {
        if (!token || !newPassword) {
            throw new common_1.HttpException('Invalid reset token or password', common_1.HttpStatus.BAD_REQUEST);
        }
        const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
        const sequelize = this.requireSequelize();
        const reset = await sequelize.transaction(async (transaction) => {
            const auth = await this.authModel.findOne({
                where: {
                    resetTokenHash: tokenHash,
                    resetTokenExpiresAt: { [sequelize_2.Op.gt]: new Date() },
                },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!auth)
                return false;
            auth.passwordHash = await bcrypt.hash(newPassword, 10);
            auth.isPasswordExpired = false;
            auth.resetTokenHash = null;
            auth.resetTokenExpiresAt = null;
            auth.passwordChangedAt = new Date();
            await auth.save({ transaction });
            return true;
        });
        if (!reset) {
            throw new common_1.HttpException('Invalid or expired reset token', common_1.HttpStatus.BAD_REQUEST);
        }
        return { message: 'Password has been reset successfully.' };
    }
    async getProfile(userId) {
        const user = await this.userModel.findByPk(userId, {
            include: [{ model: role_entity_1.Role, attributes: ['id', 'name', 'permissions'] }],
        });
        if (!user) {
            throw new common_1.HttpException('Account is unavailable', common_1.HttpStatus.NOT_FOUND);
        }
        return {
            ...toSafeUser(user),
            roleName: user.role?.name,
            permissions: user.role?.permissions,
        };
    }
    async updateProfile(userId, profile) {
        const sequelize = this.requireSequelize();
        return sequelize.transaction(async (transaction) => {
            const user = await this.userModel.findByPk(userId, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!user) {
                throw new common_1.HttpException('Account is unavailable', common_1.HttpStatus.NOT_FOUND);
            }
            user.firstName = profile.firstName.trim();
            user.lastName = profile.lastName?.trim() || null;
            await user.save({ fields: ['firstName', 'lastName'], transaction });
            return toSafeUser(user);
        });
    }
    async changePassword(userId, input) {
        const sequelize = this.requireSequelize();
        const changedUser = await sequelize.transaction(async (transaction) => {
            const user = await this.userModel.findByPk(userId, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!user) {
                throw new common_1.HttpException('Account is unavailable', common_1.HttpStatus.NOT_FOUND);
            }
            const authentication = await this.authModel.findOne({
                where: { userId: user.id, method: 'email-password' },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!authentication ||
                !(await bcrypt.compare(input.currentPassword, authentication.passwordHash))) {
                throw new common_1.HttpException('Current password is incorrect', common_1.HttpStatus.BAD_REQUEST);
            }
            if (await bcrypt.compare(input.newPassword, authentication.passwordHash)) {
                throw new common_1.HttpException('New password must be different from current password', common_1.HttpStatus.BAD_REQUEST);
            }
            authentication.passwordHash = await bcrypt.hash(input.newPassword, 10);
            authentication.isPasswordExpired = false;
            authentication.resetTokenHash = null;
            authentication.resetTokenExpiresAt = null;
            authentication.passwordChangedAt = new Date();
            await authentication.save({ transaction });
            return user;
        });
        const role = await this.roleModel.findByPk(changedUser.roleId);
        return {
            message: 'Password has been changed successfully.',
            ...this.createTokens(changedUser, role),
        };
    }
    async deleteAccount(userId, password) {
        if (!password) {
            throw new common_1.HttpException('Current password is required', common_1.HttpStatus.BAD_REQUEST);
        }
        const sequelize = this.requireSequelize();
        await sequelize.transaction(async (transaction) => {
            const user = await this.userModel.findByPk(userId, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!user || user.status !== 'ACTIVE') {
                throw new common_1.HttpException('Account is unavailable', common_1.HttpStatus.UNAUTHORIZED);
            }
            const authentication = await this.authModel.findOne({
                where: { userId: user.id },
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (!authentication ||
                authentication.method !== 'email-password' ||
                !(await bcrypt.compare(password, authentication.passwordHash))) {
                throw new common_1.HttpException('Current password is incorrect', common_1.HttpStatus.BAD_REQUEST);
            }
            const deletedIdentity = `deleted-${user.id}`;
            user.username = deletedIdentity;
            user.email = `${deletedIdentity}@deleted.invalid`;
            user.firstName = null;
            user.lastName = null;
            user.phone = null;
            await user.save({ transaction });
            await user.destroy({ transaction });
            authentication.passwordHash = await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10);
            authentication.resetTokenHash = null;
            authentication.resetTokenExpiresAt = null;
            await authentication.save({ transaction });
            await authentication.destroy({ transaction });
            await this.challengeModel.destroy({
                where: { userId: user.id },
                transaction,
            });
        });
        return { message: 'Account has been deleted.' };
    }
    async refreshToken(refreshToken, requiredPermission) {
        if (!refreshToken) {
            throw new common_1.HttpException('Refresh token is required', common_1.HttpStatus.BAD_REQUEST);
        }
        let payload;
        try {
            payload = this.jwtService.verify(refreshToken, this.options?.jwtSecret ? { secret: this.options.jwtSecret } : undefined);
        }
        catch {
            throw new common_1.HttpException('Invalid or expired refresh token', common_1.HttpStatus.UNAUTHORIZED);
        }
        if (payload.tokenType !== 'refresh') {
            throw new common_1.HttpException('Invalid or expired refresh token', common_1.HttpStatus.UNAUTHORIZED);
        }
        const userId = payload.sub ?? payload.userId ?? '';
        const check = await this.resolveActiveAuthContext(userId, false, payload.iat);
        if (!check.valid || !check.user) {
            throw new common_1.HttpException('Invalid or expired refresh token', common_1.HttpStatus.UNAUTHORIZED);
        }
        const user = await this.userService.findById(userId);
        const role = user ? await this.roleModel.findByPk(user.roleId) : null;
        if (!user || !role) {
            throw new common_1.HttpException('Invalid or expired refresh token', common_1.HttpStatus.UNAUTHORIZED);
        }
        if (requiredPermission &&
            !role.permissions?.AUTH?.includes(requiredPermission)) {
            throw new common_1.HttpException('CMS access is not allowed', common_1.HttpStatus.FORBIDDEN);
        }
        return {
            ...this.createTokens(user, role),
            ...(requiredPermission ? { permissions: role.permissions } : {}),
        };
    }
    async resolveActiveAuthContext(userId, allowInactiveRole, tokenIat) {
        const user = await this.userModel.findByPk(userId);
        if (!user || user.status !== 'ACTIVE') {
            return { valid: false, reason: 'User account is not active' };
        }
        const [role, authentication] = await Promise.all([
            this.roleModel.findByPk(user.roleId, {
                ...(allowInactiveRole ? { paranoid: false } : {}),
            }),
            this.authModel.findOne({ where: { userId: user.id } }),
        ]);
        if (!role || (role.status !== 'ACTIVE' && !allowInactiveRole)) {
            return { valid: false, reason: 'User role is not active' };
        }
        if (!authentication ||
            authentication.blockedAt ||
            authentication.isPasswordExpired ||
            !authentication.verifiedAt) {
            return { valid: false, reason: 'User authentication is not active' };
        }
        if (authentication.passwordChangedAt &&
            (typeof tokenIat !== 'number' ||
                tokenIat < Math.floor(authentication.passwordChangedAt.getTime() / 1000))) {
            return { valid: false, reason: 'Access token has been revoked' };
        }
        return {
            valid: true,
            user: {
                id: user.id,
                roleId: user.roleId,
                email: user.email,
                username: user.username,
                name: [user.firstName, user.lastName].filter(Boolean).join(' '),
                isSuperAdmin: role.name === 'Super Admin',
                permissions: role.permissions,
            },
        };
    }
    async authenticateUser(email, password, requiredPermission) {
        const user = await this.userService.findByEmail(email);
        const auth = user && user.status === 'ACTIVE'
            ? await this.authModel.findOne({ where: { userId: user.id } })
            : null;
        const isPasswordValid = await bcrypt.compare(password, auth?.passwordHash ?? DUMMY_PASSWORD_HASH);
        if (!user ||
            !auth ||
            auth.method !== 'email-password' ||
            !isPasswordValid) {
            throw new common_1.HttpException(INVALID_CREDENTIALS_MESSAGE, common_1.HttpStatus.BAD_REQUEST);
        }
        if (auth.isPasswordExpired) {
            throw new common_1.HttpException('Password has expired', common_1.HttpStatus.BAD_REQUEST);
        }
        if (auth.blockedAt) {
            throw new common_1.HttpException('User is blocked', common_1.HttpStatus.BAD_REQUEST);
        }
        if (!auth.verifiedAt) {
            throw new common_1.HttpException('User is not verified', common_1.HttpStatus.BAD_REQUEST);
        }
        const role = await this.roleModel.findByPk(user.roleId);
        if (!role || role.status !== 'ACTIVE') {
            throw new common_1.HttpException('User role is not active', common_1.HttpStatus.FORBIDDEN);
        }
        if (requiredPermission &&
            !role.permissions?.AUTH?.includes(requiredPermission)) {
            throw new common_1.HttpException('CMS access is not allowed', common_1.HttpStatus.FORBIDDEN);
        }
        return {
            user: {
                ...toSafeUser(user),
                roleName: role.name,
                permissions: role.permissions,
            },
            ...this.createTokens(user, role),
        };
    }
    createTokens(user, role) {
        const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
        const baseClaims = {
            sub: user.id,
            name: fullName,
            roleId: user.roleId,
        };
        const accessTokenExpiry = this.options?.accessTokenExpiresInSecond ??
            Number(process.env.JWT_ACCESS_TOKEN_EXPIRES_IN_SECOND ?? 900);
        const refreshTokenExpiry = this.options?.refreshTokenExpiresInSecond ??
            Number(process.env.JWT_REFRESH_TOKEN_EXPIRES_IN_SECOND ?? 604800);
        const signSecret = this.options?.jwtSecret;
        const accessToken = this.jwtService.sign({
            ...baseClaims,
            email: user.email,
            username: user.username,
            isSuperAdmin: role?.name === 'Super Admin',
            ...(role?.permissions ? { permissions: role.permissions } : {}),
            tokenType: 'access',
        }, {
            expiresIn: accessTokenExpiry,
            ...(signSecret ? { secret: signSecret } : {}),
        });
        const refreshToken = this.jwtService.sign({
            ...baseClaims,
            tokenType: 'refresh',
        }, {
            expiresIn: refreshTokenExpiry,
            ...(signSecret ? { secret: signSecret } : {}),
        });
        return { accessToken, refreshToken };
    }
    generateEmailVerificationCode() {
        return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
    }
    hashEmailVerificationCode(userId, code) {
        const secret = this.options?.otpSecret ||
            process.env.OTP_SECRET ||
            this.options?.jwtSecret ||
            process.env.JWT_SECRET;
        if (!secret) {
            throw new Error('OTP_SECRET or JWT_SECRET must be configured.');
        }
        return crypto
            .createHmac('sha256', secret)
            .update(`${auth_challenge_entity_1.AuthChallengeType.EmailVerification}:${userId}:${code}`)
            .digest('hex');
    }
    async createEmailVerificationChallenge(userId, code, transaction) {
        const now = new Date();
        await this.challengeModel.destroy({
            where: {
                userId,
                type: auth_challenge_entity_1.AuthChallengeType.EmailVerification,
                [sequelize_2.Op.or]: [
                    { consumedAt: { [sequelize_2.Op.ne]: null } },
                    { expiresAt: { [sequelize_2.Op.lte]: now } },
                ],
            },
            ...(transaction ? { transaction } : {}),
        });
        await this.challengeModel.update({ consumedAt: now }, {
            where: {
                userId,
                type: auth_challenge_entity_1.AuthChallengeType.EmailVerification,
                consumedAt: null,
            },
            ...(transaction ? { transaction } : {}),
        });
        await this.challengeModel.create({
            userId,
            type: auth_challenge_entity_1.AuthChallengeType.EmailVerification,
            codeHash: this.hashEmailVerificationCode(userId, code),
            expiresAt: new Date(now.getTime() + EMAIL_OTP_TTL_MS),
            attempts: 0,
            consumedAt: null,
        }, transaction ? { transaction } : undefined);
    }
    async issueEmailVerification(user, enforceResendDelay) {
        const sequelize = this.requireSequelize();
        const code = this.generateEmailVerificationCode();
        const transaction = await sequelize.transaction();
        try {
            const currentUser = await this.userModel.findByPk(user.id, {
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            const authentication = currentUser
                ? await this.authModel.findOne({
                    where: { userId: currentUser.id },
                    transaction,
                    lock: transaction.LOCK.UPDATE,
                })
                : null;
            if (!currentUser || !authentication || authentication.verifiedAt) {
                await transaction.rollback();
                return;
            }
            const latestChallenge = await this.challengeModel.findOne({
                where: {
                    userId: user.id,
                    type: auth_challenge_entity_1.AuthChallengeType.EmailVerification,
                },
                order: [['createdAt', 'DESC']],
                transaction,
                lock: transaction.LOCK.UPDATE,
            });
            if (enforceResendDelay &&
                latestChallenge &&
                Date.now() - latestChallenge.createdAt.getTime() <
                    EMAIL_OTP_RESEND_DELAY_MS) {
                throw new common_1.HttpException('Please wait before requesting another verification code.', common_1.HttpStatus.TOO_MANY_REQUESTS);
            }
            await this.createEmailVerificationChallenge(user.id, code, transaction);
            await transaction.commit();
        }
        catch (error) {
            await transaction.rollback();
            throw error;
        }
        await this.sendVerificationCode(user.email, code);
    }
    async sendVerificationCode(email, code) {
        try {
            await this.mailService.sendEmailVerificationCode(email, code);
        }
        catch (error) {
            this.logger.error('Failed to deliver email verification code.', error instanceof Error ? error.stack : String(error));
            throw new common_1.ServiceUnavailableException('Account was created, but verification code could not be sent. Please request a new code.');
        }
    }
    async sendAccountExistsNotice(email) {
        try {
            await this.mailService.sendAccountExistsNotice(email);
        }
        catch (error) {
            this.logger.error('Failed to deliver account-exists notice.', error instanceof Error ? error.stack : String(error));
        }
    }
    requireSequelize() {
        const sequelize = this.userModel.sequelize;
        if (!sequelize) {
            throw new Error('Database connection is unavailable.');
        }
        return sequelize;
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = AuthService_1 = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, sequelize_1.InjectModel)(user_entity_1.User)),
    __param(1, (0, sequelize_1.InjectModel)(auth_entity_1.Authentication)),
    __param(2, (0, sequelize_1.InjectModel)(role_entity_1.Role)),
    __param(3, (0, sequelize_1.InjectModel)(auth_challenge_entity_1.AuthChallenge)),
    __param(7, (0, common_1.Optional)()),
    __param(7, (0, common_1.Inject)(auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN)),
    __metadata("design:paramtypes", [Object, Object, Object, Object, mail_service_1.MailService,
        user_service_1.UserService,
        jwt_1.JwtService, Object])
], AuthService);
//# sourceMappingURL=auth.service.js.map