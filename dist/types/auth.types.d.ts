import type { InjectionToken, ModuleMetadata, OptionalFactoryDependency } from '@nestjs/common';
export declare enum AuthVerificationMode {
    LOCAL = "local",
    STATELESS = "stateless",
    HYBRID = "hybrid",
    REMOTE = "remote"
}
export declare enum AuthTransportType {
    TCP = "TCP",
    REDIS = "REDIS"
}
export type GenericRolePermissions = Record<string, readonly string[]>;
export interface PermissionRequirement {
    resource: string;
    action: string;
}
export interface AuthenticatedUser {
    id: string;
    roleId: string;
    email?: string;
    username?: string;
    name?: string;
    isSuperAdmin: boolean;
    canManageStores?: boolean;
    permissions?: GenericRolePermissions;
}
export interface AccessTokenPayload {
    sub?: string;
    userId?: string;
    email?: string;
    username?: string;
    name?: string;
    roleId?: string;
    isSuperAdmin?: boolean;
    canManageStores?: boolean;
    permissions?: GenericRolePermissions;
    tokenType?: string;
    iat?: number;
    exp?: number;
}
export interface VerifyTokenRpcRequest {
    token: string;
    allowInactiveRole?: boolean;
}
export interface VerifyTokenRpcResponse {
    valid: boolean;
    reason?: string;
    user?: AuthenticatedUser;
}
export interface GetUserRpcRequest {
    userId: string;
    allowInactiveRole?: boolean;
}
export interface CheckPermissionRpcRequest {
    userId: string;
    resource: string;
    action: string;
}
export interface TokenVerifier {
    verifyToken(token: string, allowInactiveRole?: boolean): Promise<VerifyTokenRpcResponse>;
}
export interface LibsAuthMailOptions {
    driver?: 'log' | 'resend' | 'smtp';
    from?: string;
    appName?: string;
    resendApiKey?: string;
    smtpHost?: string;
    smtpPort?: number;
    smtpSecure?: boolean;
    smtpUser?: string;
    smtpPass?: string;
}
export interface LibsAuthModuleOptions {
    jwtSecret: string;
    otpSecret?: string;
    accessTokenExpiresInSecond?: number;
    refreshTokenExpiresInSecond?: number;
    webUrl?: string;
    extraPermissions?: GenericRolePermissions;
    mail?: LibsAuthMailOptions;
}
export interface LibsAuthModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
    inject?: Array<InjectionToken | OptionalFactoryDependency>;
    useFactory: (...args: any[]) => Promise<LibsAuthModuleOptions> | LibsAuthModuleOptions;
}
export interface AuthClientModuleOptions {
    mode?: AuthVerificationMode;
    jwtSecret?: string;
    transport?: AuthTransportType;
    tcpHost?: string;
    tcpPort?: number;
    redisHost?: string;
    redisPort?: number;
    redisPassword?: string;
    rpcTimeoutMs?: number;
    cacheTtlMs?: number;
    fallbackToStatelessOnRpcError?: boolean;
}
export interface AuthClientModuleAsyncOptions extends Pick<ModuleMetadata, 'imports'> {
    inject?: Array<InjectionToken | OptionalFactoryDependency>;
    useFactory: (...args: any[]) => Promise<AuthClientModuleOptions> | AuthClientModuleOptions;
}
