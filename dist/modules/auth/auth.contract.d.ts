export declare class LoginUserDto {
    email: string;
    password: string;
}
export declare class RegisterUserDto {
    email: string;
    password: string;
    firstName: string;
    lastName?: string;
    isCheckAgreement: boolean;
}
export declare class VerifyEmailDto {
    email: string;
    code: string;
}
export declare class ResendEmailVerificationDto {
    email: string;
}
export declare class ForgotPasswordDto {
    email: string;
}
export declare class ResetPasswordDto {
    newPassword: string;
    resetToken: string;
}
export declare class ChangePasswordDto {
    currentPassword: string;
    newPassword: string;
}
export declare class UpdateProfileDto {
    firstName: string;
    lastName?: string;
}
export declare class DeleteAccountDto {
    password: string;
}
export declare class RefreshTokenDto {
    refreshToken: string;
}
