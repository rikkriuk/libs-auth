import { JwtService } from '@nestjs/jwt';
import type { AuthenticatedUser, LibsAuthModuleOptions, TokenVerifier, VerifyTokenRpcResponse } from '../../types/auth.types';
import { MailService } from '../mail/mail.service';
import { Role } from '../roles/role.entity';
import { BASE_ROLE_PERMISSIONS } from '../roles/role.permissions';
import { User } from '../users/user.entity';
import { UserService } from '../users/user.service';
import { AuthChallenge } from './auth-challenge.entity';
import type { ChangePasswordDto, RegisterUserDto, UpdateProfileDto } from './auth.contract';
import { Authentication } from './auth.entity';
type AuthPermission = (typeof BASE_ROLE_PERMISSIONS.AUTH)[number];
export declare class AuthService implements TokenVerifier {
    private readonly userModel;
    private readonly authModel;
    private readonly roleModel;
    private readonly challengeModel;
    private readonly mailService;
    private readonly userService;
    private readonly jwtService;
    private readonly options?;
    private readonly logger;
    constructor(userModel: typeof User, authModel: typeof Authentication, roleModel: typeof Role, challengeModel: typeof AuthChallenge, mailService: MailService, userService: UserService, jwtService: JwtService, options?: LibsAuthModuleOptions | undefined);
    verifyToken(token: string, allowInactiveRole?: boolean): Promise<VerifyTokenRpcResponse>;
    getAuthenticatedUser(userId: string, allowInactiveRole?: boolean): Promise<AuthenticatedUser | null>;
    checkUserPermission(userId: string, resource: string, action: string): Promise<{
        allowed: boolean;
    }>;
    loginUser(email: string, password: string): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            roleName: string;
            permissions: import("../roles/role.permissions").RolePermissions;
            id: string;
            email: string;
            username: string;
            firstName: string | null;
            lastName: string | null;
            roleId: string;
            status: string;
        };
    }>;
    loginCmsUser(email: string, password: string): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            roleName: string;
            permissions: import("../roles/role.permissions").RolePermissions;
            id: string;
            email: string;
            username: string;
            firstName: string | null;
            lastName: string | null;
            roleId: string;
            status: string;
        };
    }>;
    registerCustomer(input: RegisterUserDto): Promise<{
        verificationRequired: boolean;
        email: string;
    }>;
    verifyEmail(emailInput: string, code: string): Promise<{
        user: {
            id: string;
            email: string;
            username: string;
            firstName: string | null;
            lastName: string | null;
            roleId: string;
            status: string;
        };
        accessToken: string;
        refreshToken: string;
    }>;
    resendEmailVerification(emailInput: string): Promise<{
        message: string;
    }>;
    forgotPassword(email: string): Promise<{
        message: string;
    }>;
    resetPassword(token: string, newPassword: string): Promise<{
        message: string;
    }>;
    getProfile(userId: string): Promise<{
        roleName: string;
        permissions: import("../roles/role.permissions").RolePermissions;
        id: string;
        email: string;
        username: string;
        firstName: string | null;
        lastName: string | null;
        roleId: string;
        status: string;
    }>;
    updateProfile(userId: string, profile: UpdateProfileDto): Promise<{
        id: string;
        email: string;
        username: string;
        firstName: string | null;
        lastName: string | null;
        roleId: string;
        status: string;
    }>;
    changePassword(userId: string, input: ChangePasswordDto): Promise<{
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    deleteAccount(userId: string, password: string): Promise<{
        message: string;
    }>;
    refreshToken(refreshToken: string, requiredPermission?: AuthPermission): Promise<{
        permissions?: import("../roles/role.permissions").RolePermissions | undefined;
        accessToken: string;
        refreshToken: string;
    }>;
    private resolveActiveAuthContext;
    private authenticateUser;
    private createTokens;
    private generateEmailVerificationCode;
    private hashEmailVerificationCode;
    private createEmailVerificationChallenge;
    private issueEmailVerification;
    private sendVerificationCode;
    private sendAccountExistsNotice;
    private requireSequelize;
}
export {};
