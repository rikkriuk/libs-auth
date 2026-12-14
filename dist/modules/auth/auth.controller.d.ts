import type { AuthenticatedUser } from '../../types/auth.types';
import { ChangePasswordDto, DeleteAccountDto, ForgotPasswordDto, LoginUserDto, RefreshTokenDto, RegisterUserDto, ResendEmailVerificationDto, ResetPasswordDto, UpdateProfileDto, VerifyEmailDto } from './auth.contract';
import { AuthService } from './auth.service';
export declare class AuthController {
    private readonly authService;
    constructor(authService: AuthService);
    health(): {
        status: string;
        module: string;
        timestamp: string;
    };
    loginUser(data: LoginUserDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            roleName: string;
            permissions: import("../..").RolePermissions;
            id: string;
            email: string;
            username: string;
            firstName: string | null;
            lastName: string | null;
            roleId: string;
            status: string;
        };
    }>;
    signInUser(data: LoginUserDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            roleName: string;
            permissions: import("../..").RolePermissions;
            id: string;
            email: string;
            username: string;
            firstName: string | null;
            lastName: string | null;
            roleId: string;
            status: string;
        };
    }>;
    loginCmsUser(data: LoginUserDto): Promise<{
        accessToken: string;
        refreshToken: string;
        user: {
            roleName: string;
            permissions: import("../..").RolePermissions;
            id: string;
            email: string;
            username: string;
            firstName: string | null;
            lastName: string | null;
            roleId: string;
            status: string;
        };
    }>;
    registerCustomer(data: RegisterUserDto): Promise<{
        verificationRequired: boolean;
        email: string;
    }>;
    verifyEmail(data: VerifyEmailDto): Promise<{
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
    resendEmailVerification(data: ResendEmailVerificationDto): Promise<{
        message: string;
    }>;
    forgotPassword(data: ForgotPasswordDto): Promise<{
        message: string;
    }>;
    resetPassword(data: ResetPasswordDto): Promise<{
        message: string;
    }>;
    refreshToken(data: RefreshTokenDto): Promise<{
        permissions?: import("../..").RolePermissions | undefined;
        accessToken: string;
        refreshToken: string;
    }>;
    refreshCmsToken(data: RefreshTokenDto): Promise<{
        permissions?: import("../..").RolePermissions | undefined;
        accessToken: string;
        refreshToken: string;
    }>;
    getMe(user: AuthenticatedUser): AuthenticatedUser;
    getProfile(user: AuthenticatedUser): Promise<{
        roleName: string;
        permissions: import("../..").RolePermissions;
        id: string;
        email: string;
        username: string;
        firstName: string | null;
        lastName: string | null;
        roleId: string;
        status: string;
    }>;
    updateProfile(user: AuthenticatedUser, data: UpdateProfileDto): Promise<{
        id: string;
        email: string;
        username: string;
        firstName: string | null;
        lastName: string | null;
        roleId: string;
        status: string;
    }>;
    changePassword(user: AuthenticatedUser, data: ChangePasswordDto): Promise<{
        accessToken: string;
        refreshToken: string;
        message: string;
    }>;
    deleteAccount(user: AuthenticatedUser, data: DeleteAccountDto): Promise<{
        message: string;
    }>;
}
