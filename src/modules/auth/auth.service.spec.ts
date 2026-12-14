import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { ROLE_USER_ID } from '../roles/role.permissions';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const secret = 'test-secret-with-more-than-32-characters-002';
  const jwtService = new JwtService({ secret });

  function makeService(overrides: Record<string, any> = {}) {
    const userModel: any = overrides.userModel ?? {
      findByPk: jest.fn(),
      findOne: jest.fn(),
      create: jest.fn(),
      sequelize: {
        transaction: jest.fn(),
      },
    };
    const authModel: any = overrides.authModel ?? {
      findOne: jest.fn(),
      create: jest.fn(),
    };
    const roleModel: any = overrides.roleModel ?? {
      findByPk: jest.fn(),
      findOne: jest.fn(),
    };
    const challengeModel: any = overrides.challengeModel ?? {
      findOne: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      destroy: jest.fn(),
    };
    const mailService: any = overrides.mailService ?? {
      sendEmailVerificationCode: jest.fn(),
      sendAccountExistsNotice: jest.fn(),
      sendResetPasswordEmail: jest.fn(),
    };
    const userService: any = overrides.userService ?? {
      findByEmail: jest.fn(),
      findById: jest.fn(),
    };

    const service = new AuthService(
      userModel,
      authModel,
      roleModel,
      challengeModel,
      mailService,
      userService,
      jwtService,
      { jwtSecret: secret, otpSecret: secret },
    );

    return {
      service,
      userModel,
      authModel,
      roleModel,
      challengeModel,
      mailService,
      userService,
    };
  }

  it('logs in an active verified user and issues access & refresh tokens', async () => {
    const passwordHash = await bcrypt.hash('StrongPass!1', 10);
    const { service, userModel, userService, authModel, roleModel } =
      makeService();

    const user = {
      id: 'user-100',
      email: 'riki@example.com',
      username: 'riki',
      firstName: 'Riki',
      lastName: 'Ridwan',
      roleId: ROLE_USER_ID,
      status: 'ACTIVE',
    };

    userService.findByEmail.mockResolvedValue(user);
    userModel.findByPk.mockResolvedValue(user);
    authModel.findOne.mockResolvedValue({
      userId: user.id,
      method: 'email-password',
      passwordHash,
      isPasswordExpired: false,
      blockedAt: null,
      verifiedAt: new Date(),
    });
    roleModel.findByPk.mockResolvedValue({
      id: ROLE_USER_ID,
      name: 'Customer',
      status: 'ACTIVE',
      permissions: { AUTH: ['LOGIN_WEB'], CONTACT: ['CREATE'] },
    });

    const res = await service.loginUser('riki@example.com', 'StrongPass!1');
    expect(res.user.email).toBe('riki@example.com');
    expect(res.accessToken).toBeTruthy();
    expect(res.refreshToken).toBeTruthy();

    const verified = await service.verifyToken(res.accessToken);
    expect(verified.valid).toBe(true);
    expect(verified.user?.id).toBe('user-100');
    expect(verified.user?.permissions).toEqual({
      AUTH: ['LOGIN_WEB'],
      CONTACT: ['CREATE'],
    });
  });

  it('rejects revoked access token if passwordChangedAt is newer than iat', async () => {
    const { service, userModel, authModel, roleModel } = makeService();
    const token = jwtService.sign({
      sub: 'user-revoked',
      tokenType: 'access',
      iat: Math.floor(Date.now() / 1000) - 120,
    });

    userModel.findByPk.mockResolvedValue({
      id: 'user-revoked',
      roleId: ROLE_USER_ID,
      status: 'ACTIVE',
    });
    roleModel.findByPk.mockResolvedValue({
      id: ROLE_USER_ID,
      name: 'User',
      status: 'ACTIVE',
      permissions: {},
    });
    authModel.findOne.mockResolvedValue({
      userId: 'user-revoked',
      verifiedAt: new Date(),
      blockedAt: null,
      isPasswordExpired: false,
      passwordChangedAt: new Date(),
    });

    const verified = await service.verifyToken(token);
    expect(verified.valid).toBe(false);
    expect(verified.reason).toBe('Access token has been revoked');
  });

  it('rejects login for wrong password cleanly', async () => {
    const passwordHash = await bcrypt.hash('Correct!1', 10);
    const { service, userService, authModel } = makeService();

    userService.findByEmail.mockResolvedValue({
      id: 'u-1',
      status: 'ACTIVE',
      roleId: ROLE_USER_ID,
    });
    authModel.findOne.mockResolvedValue({
      userId: 'u-1',
      method: 'email-password',
      passwordHash,
      verifiedAt: new Date(),
    });

    await expect(
      service.loginUser('riki@example.com', 'WrongPass!1'),
    ).rejects.toThrow('Invalid email or password');
  });
});
