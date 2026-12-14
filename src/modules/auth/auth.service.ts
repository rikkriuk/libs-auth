import {
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import * as crypto from 'node:crypto';
import { Op, UniqueConstraintError, type Transaction } from 'sequelize';
import { LIBS_AUTH_OPTIONS_TOKEN } from '../../constants/auth.constants';
import { hasPermission } from '../../helpers/permission.helper';
import type {
  AccessTokenPayload,
  AuthenticatedUser,
  LibsAuthModuleOptions,
  TokenVerifier,
  VerifyTokenRpcResponse,
} from '../../types/auth.types';
import { MailService } from '../mail/mail.service';
import { Role } from '../roles/role.entity';
import { BASE_ROLE_PERMISSIONS, ROLE_USER_ID } from '../roles/role.permissions';
import { User } from '../users/user.entity';
import { UserService } from '../users/user.service';
import { AuthChallenge, AuthChallengeType } from './auth-challenge.entity';
import type {
  ChangePasswordDto,
  RegisterUserDto,
  UpdateProfileDto,
} from './auth.contract';
import { Authentication } from './auth.entity';

type AuthPermission = (typeof BASE_ROLE_PERMISSIONS.AUTH)[number];

const EMAIL_OTP_TTL_MS = 10 * 60 * 1000;
const EMAIL_OTP_RESEND_DELAY_MS = 60 * 1000;
const EMAIL_OTP_MAX_ATTEMPTS = 5;
const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';
const DUMMY_PASSWORD_HASH = bcrypt.hashSync(
  'rikkriuk-dummy-password-guard',
  10,
);

const toSafeUser = (user: User) => ({
  id: user.id,
  email: user.email,
  username: user.username,
  firstName: user.firstName,
  lastName: user.lastName,
  roleId: user.roleId,
  status: user.status,
});

@Injectable()
export class AuthService implements TokenVerifier {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(Authentication)
    private readonly authModel: typeof Authentication,
    @InjectModel(Role) private readonly roleModel: typeof Role,
    @InjectModel(AuthChallenge)
    private readonly challengeModel: typeof AuthChallenge,
    private readonly mailService: MailService,
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    @Optional()
    @Inject(LIBS_AUTH_OPTIONS_TOKEN)
    private readonly options?: LibsAuthModuleOptions,
  ) {}

  async verifyToken(
    token: string,
    allowInactiveRole = false,
  ): Promise<VerifyTokenRpcResponse> {
    let payload: AccessTokenPayload;
    try {
      payload = this.jwtService.verify<AccessTokenPayload>(
        token,
        this.options?.jwtSecret ? { secret: this.options.jwtSecret } : undefined,
      );
    } catch {
      return { valid: false, reason: 'Invalid or expired access token' };
    }

    const userId = payload.sub ?? payload.userId;
    if (payload.tokenType !== 'access' || !userId) {
      return { valid: false, reason: 'Access token claims are invalid' };
    }

    return this.resolveActiveAuthContext(
      userId,
      allowInactiveRole,
      payload.iat,
    );
  }

  async getAuthenticatedUser(
    userId: string,
    allowInactiveRole = false,
  ): Promise<AuthenticatedUser | null> {
    const check = await this.resolveActiveAuthContext(userId, allowInactiveRole);
    return check.valid && check.user ? check.user : null;
  }

  async checkUserPermission(
    userId: string,
    resource: string,
    action: string,
  ): Promise<{ allowed: boolean }> {
    const user = await this.getAuthenticatedUser(userId, false);
    if (!user) {
      return { allowed: false };
    }
    return {
      allowed: hasPermission(user.permissions, { resource, action }),
    };
  }

  async loginUser(email: string, password: string) {
    return this.authenticateUser(email, password);
  }

  async loginCmsUser(email: string, password: string) {
    return this.authenticateUser(email, password, 'LOGIN_CMS');
  }

  async registerCustomer(input: RegisterUserDto) {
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
      where: { id: ROLE_USER_ID, status: 'ACTIVE' },
    });
    if (!defaultRole) {
      throw new HttpException(
        'Default user role is not configured',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const code = this.generateEmailVerificationCode();
    const sequelize = this.requireSequelize();
    const transaction = await sequelize.transaction();

    let user: User;
    try {
      user = await this.userModel.create(
        {
          username: email,
          email,
          firstName,
          lastName: lastName || null,
          roleId: defaultRole.id,
          status: 'ACTIVE',
        },
        { transaction },
      );

      await this.authModel.create(
        {
          userId: user.id,
          method: 'email-password',
          passwordHash,
          isPasswordExpired: false,
          verifiedAt: null,
          blockedAt: null,
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        },
        { transaction },
      );

      await this.createEmailVerificationChallenge(user.id, code, transaction);
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      if (error instanceof UniqueConstraintError) {
        return { verificationRequired: true, email };
      }
      throw error;
    }

    await this.sendVerificationCode(email, code);
    return { verificationRequired: true, email };
  }

  async verifyEmail(emailInput: string, code: string) {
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
              type: AuthChallengeType.EmailVerification,
              consumedAt: null,
            },
            order: [['createdAt', 'DESC']],
            transaction,
            lock: transaction.LOCK.UPDATE,
          })
        : null;

      if (
        !user ||
        !authentication ||
        authentication.verifiedAt ||
        !challenge
      ) {
        return { verified: false };
      }

      const now = new Date();
      if (
        challenge.expiresAt <= now ||
        challenge.attempts >= EMAIL_OTP_MAX_ATTEMPTS
      ) {
        return { verified: false };
      }

      const expectedHash = this.hashEmailVerificationCode(user.id, code);
      const storedHash = Buffer.from(challenge.codeHash, 'hex');
      const candidateHash = Buffer.from(expectedHash, 'hex');
      const matches =
        storedHash.length === candidateHash.length &&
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
      throw new HttpException(
        'Invalid or expired email verification code',
        HttpStatus.BAD_REQUEST,
      );
    }

    const role = await this.roleModel.findByPk(result.user.roleId);
    return {
      ...this.createTokens(result.user, role),
      user: toSafeUser(result.user),
    };
  }

  async resendEmailVerification(emailInput: string) {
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

  async forgotPassword(email: string) {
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
    } catch (error) {
      this.logger.error(
        'Failed to deliver password reset link.',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Password reset email could not be delivered.',
      );
    }

    return {
      message: 'If the account exists, a password reset link has been sent.',
    };
  }

  async resetPassword(token: string, newPassword: string) {
    if (!token || !newPassword) {
      throw new HttpException(
        'Invalid reset token or password',
        HttpStatus.BAD_REQUEST,
      );
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const sequelize = this.requireSequelize();

    const reset = await sequelize.transaction(async (transaction) => {
      const auth = await this.authModel.findOne({
        where: {
          resetTokenHash: tokenHash,
          resetTokenExpiresAt: { [Op.gt]: new Date() },
        },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!auth) return false;

      auth.passwordHash = await bcrypt.hash(newPassword, 10);
      auth.isPasswordExpired = false;
      auth.resetTokenHash = null;
      auth.resetTokenExpiresAt = null;
      auth.passwordChangedAt = new Date();
      await auth.save({ transaction });
      return true;
    });

    if (!reset) {
      throw new HttpException(
        'Invalid or expired reset token',
        HttpStatus.BAD_REQUEST,
      );
    }

    return { message: 'Password has been reset successfully.' };
  }

  async getProfile(userId: string) {
    const user = await this.userModel.findByPk(userId, {
      include: [{ model: Role, attributes: ['id', 'name', 'permissions'] }],
    });
    if (!user) {
      throw new HttpException('Account is unavailable', HttpStatus.NOT_FOUND);
    }

    return {
      ...toSafeUser(user),
      roleName: user.role?.name,
      permissions: user.role?.permissions,
    };
  }

  async updateProfile(userId: string, profile: UpdateProfileDto) {
    const sequelize = this.requireSequelize();
    return sequelize.transaction(async (transaction) => {
      const user = await this.userModel.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!user) {
        throw new HttpException('Account is unavailable', HttpStatus.NOT_FOUND);
      }

      user.firstName = profile.firstName.trim();
      user.lastName = profile.lastName?.trim() || null;
      await user.save({ fields: ['firstName', 'lastName'], transaction });
      return toSafeUser(user);
    });
  }

  async changePassword(userId: string, input: ChangePasswordDto) {
    const sequelize = this.requireSequelize();
    const changedUser = await sequelize.transaction(async (transaction) => {
      const user = await this.userModel.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!user) {
        throw new HttpException('Account is unavailable', HttpStatus.NOT_FOUND);
      }
      const authentication = await this.authModel.findOne({
        where: { userId: user.id, method: 'email-password' },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (
        !authentication ||
        !(await bcrypt.compare(
          input.currentPassword,
          authentication.passwordHash,
        ))
      ) {
        throw new HttpException(
          'Current password is incorrect',
          HttpStatus.BAD_REQUEST,
        );
      }
      if (
        await bcrypt.compare(input.newPassword, authentication.passwordHash)
      ) {
        throw new HttpException(
          'New password must be different from current password',
          HttpStatus.BAD_REQUEST,
        );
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

  async deleteAccount(userId: string, password: string) {
    if (!password) {
      throw new HttpException(
        'Current password is required',
        HttpStatus.BAD_REQUEST,
      );
    }
    const sequelize = this.requireSequelize();

    await sequelize.transaction(async (transaction) => {
      const user = await this.userModel.findByPk(userId, {
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (!user || user.status !== 'ACTIVE') {
        throw new HttpException(
          'Account is unavailable',
          HttpStatus.UNAUTHORIZED,
        );
      }

      const authentication = await this.authModel.findOne({
        where: { userId: user.id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (
        !authentication ||
        authentication.method !== 'email-password' ||
        !(await bcrypt.compare(password, authentication.passwordHash))
      ) {
        throw new HttpException(
          'Current password is incorrect',
          HttpStatus.BAD_REQUEST,
        );
      }

      const deletedIdentity = `deleted-${user.id}`;
      user.username = deletedIdentity;
      user.email = `${deletedIdentity}@deleted.invalid`;
      user.firstName = null;
      user.lastName = null;
      user.phone = null;
      await user.save({ transaction });
      await user.destroy({ transaction });

      authentication.passwordHash = await bcrypt.hash(
        crypto.randomBytes(32).toString('hex'),
        10,
      );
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

  async refreshToken(
    refreshToken: string,
    requiredPermission?: AuthPermission,
  ) {
    if (!refreshToken) {
      throw new HttpException(
        'Refresh token is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    let payload: AccessTokenPayload;
    try {
      payload = this.jwtService.verify<AccessTokenPayload>(
        refreshToken,
        this.options?.jwtSecret ? { secret: this.options.jwtSecret } : undefined,
      );
    } catch {
      throw new HttpException(
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (payload.tokenType !== 'refresh') {
      throw new HttpException(
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const userId = payload.sub ?? payload.userId ?? '';
    const check = await this.resolveActiveAuthContext(
      userId,
      false,
      payload.iat,
    );
    if (!check.valid || !check.user) {
      throw new HttpException(
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    const user = await this.userService.findById(userId);
    const role = user ? await this.roleModel.findByPk(user.roleId) : null;
    if (!user || !role) {
      throw new HttpException(
        'Invalid or expired refresh token',
        HttpStatus.UNAUTHORIZED,
      );
    }

    if (
      requiredPermission &&
      !role.permissions?.AUTH?.includes(requiredPermission)
    ) {
      throw new HttpException('CMS access is not allowed', HttpStatus.FORBIDDEN);
    }

    return {
      ...this.createTokens(user, role),
      ...(requiredPermission ? { permissions: role.permissions } : {}),
    };
  }

  private async resolveActiveAuthContext(
    userId: string,
    allowInactiveRole: boolean,
    tokenIat?: number,
  ): Promise<VerifyTokenRpcResponse> {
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
    if (
      !authentication ||
      authentication.blockedAt ||
      authentication.isPasswordExpired ||
      !authentication.verifiedAt
    ) {
      return { valid: false, reason: 'User authentication is not active' };
    }
    if (
      authentication.passwordChangedAt &&
      (typeof tokenIat !== 'number' ||
        tokenIat < Math.floor(authentication.passwordChangedAt.getTime() / 1000))
    ) {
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

  private async authenticateUser(
    email: string,
    password: string,
    requiredPermission?: AuthPermission,
  ) {
    const user = await this.userService.findByEmail(email);
    const auth =
      user && user.status === 'ACTIVE'
        ? await this.authModel.findOne({ where: { userId: user.id } })
        : null;

    const isPasswordValid = await bcrypt.compare(
      password,
      auth?.passwordHash ?? DUMMY_PASSWORD_HASH,
    );
    if (
      !user ||
      !auth ||
      auth.method !== 'email-password' ||
      !isPasswordValid
    ) {
      throw new HttpException(
        INVALID_CREDENTIALS_MESSAGE,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (auth.isPasswordExpired) {
      throw new HttpException('Password has expired', HttpStatus.BAD_REQUEST);
    }
    if (auth.blockedAt) {
      throw new HttpException('User is blocked', HttpStatus.BAD_REQUEST);
    }
    if (!auth.verifiedAt) {
      throw new HttpException('User is not verified', HttpStatus.BAD_REQUEST);
    }

    const role = await this.roleModel.findByPk(user.roleId);
    if (!role || role.status !== 'ACTIVE') {
      throw new HttpException('User role is not active', HttpStatus.FORBIDDEN);
    }
    if (
      requiredPermission &&
      !role.permissions?.AUTH?.includes(requiredPermission)
    ) {
      throw new HttpException('CMS access is not allowed', HttpStatus.FORBIDDEN);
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

  private createTokens(user: User, role?: Role | null) {
    const fullName = [user.firstName, user.lastName].filter(Boolean).join(' ');
    const baseClaims = {
      sub: user.id,
      name: fullName,
      roleId: user.roleId,
    };

    const accessTokenExpiry =
      this.options?.accessTokenExpiresInSecond ??
      Number(process.env.JWT_ACCESS_TOKEN_EXPIRES_IN_SECOND ?? 900);
    const refreshTokenExpiry =
      this.options?.refreshTokenExpiresInSecond ??
      Number(process.env.JWT_REFRESH_TOKEN_EXPIRES_IN_SECOND ?? 604800);

    const signSecret = this.options?.jwtSecret;
    const accessToken = this.jwtService.sign(
      {
        ...baseClaims,
        email: user.email,
        username: user.username,
        isSuperAdmin: role?.name === 'Super Admin',
        ...(role?.permissions ? { permissions: role.permissions } : {}),
        tokenType: 'access',
      },
      {
        expiresIn: accessTokenExpiry,
        ...(signSecret ? { secret: signSecret } : {}),
      },
    );

    const refreshToken = this.jwtService.sign(
      {
        ...baseClaims,
        tokenType: 'refresh',
      },
      {
        expiresIn: refreshTokenExpiry,
        ...(signSecret ? { secret: signSecret } : {}),
      },
    );

    return { accessToken, refreshToken };
  }

  private generateEmailVerificationCode() {
    return crypto.randomInt(0, 1_000_000).toString().padStart(6, '0');
  }

  private hashEmailVerificationCode(userId: string, code: string) {
    const secret =
      this.options?.otpSecret ||
      process.env.OTP_SECRET ||
      this.options?.jwtSecret ||
      process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('OTP_SECRET or JWT_SECRET must be configured.');
    }
    return crypto
      .createHmac('sha256', secret)
      .update(`${AuthChallengeType.EmailVerification}:${userId}:${code}`)
      .digest('hex');
  }

  private async createEmailVerificationChallenge(
    userId: string,
    code: string,
    transaction?: Transaction,
  ) {
    const now = new Date();
    await this.challengeModel.destroy({
      where: {
        userId,
        type: AuthChallengeType.EmailVerification,
        [Op.or]: [
          { consumedAt: { [Op.ne]: null } },
          { expiresAt: { [Op.lte]: now } },
        ],
      },
      ...(transaction ? { transaction } : {}),
    });
    await this.challengeModel.update(
      { consumedAt: now },
      {
        where: {
          userId,
          type: AuthChallengeType.EmailVerification,
          consumedAt: null,
        },
        ...(transaction ? { transaction } : {}),
      },
    );
    await this.challengeModel.create(
      {
        userId,
        type: AuthChallengeType.EmailVerification,
        codeHash: this.hashEmailVerificationCode(userId, code),
        expiresAt: new Date(now.getTime() + EMAIL_OTP_TTL_MS),
        attempts: 0,
        consumedAt: null,
      },
      transaction ? { transaction } : undefined,
    );
  }

  private async issueEmailVerification(
    user: User,
    enforceResendDelay: boolean,
  ) {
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
          type: AuthChallengeType.EmailVerification,
        },
        order: [['createdAt', 'DESC']],
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      if (
        enforceResendDelay &&
        latestChallenge &&
        Date.now() - latestChallenge.createdAt.getTime() <
          EMAIL_OTP_RESEND_DELAY_MS
      ) {
        throw new HttpException(
          'Please wait before requesting another verification code.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      await this.createEmailVerificationChallenge(user.id, code, transaction);
      await transaction.commit();
    } catch (error) {
      await transaction.rollback();
      throw error;
    }

    await this.sendVerificationCode(user.email, code);
  }

  private async sendVerificationCode(email: string, code: string) {
    try {
      await this.mailService.sendEmailVerificationCode(email, code);
    } catch (error) {
      this.logger.error(
        'Failed to deliver email verification code.',
        error instanceof Error ? error.stack : String(error),
      );
      throw new ServiceUnavailableException(
        'Account was created, but verification code could not be sent. Please request a new code.',
      );
    }
  }

  private async sendAccountExistsNotice(email: string) {
    try {
      await this.mailService.sendAccountExistsNotice(email);
    } catch (error) {
      this.logger.error(
        'Failed to deliver account-exists notice.',
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private requireSequelize() {
    const sequelize = this.userModel.sequelize;
    if (!sequelize) {
      throw new Error('Database connection is unavailable.');
    }
    return sequelize;
  }
}
