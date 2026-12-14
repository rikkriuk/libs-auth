import type { GenericRolePermissions } from '../../types/auth.types';
export declare const ROLE_USER_ID = "b96b2590-06df-4afa-bf6d-312e96d07e35";
export declare const ROLE_SUPERADMIN_ID = "e44ab868-2a58-4b7c-a448-b5547eca263a";
export declare const BASE_ROLE_PERMISSIONS: {
    readonly AUTH: readonly ["LOGIN_CMS", "LOGIN_WEB"];
    readonly ROLE: readonly ["LIST", "DETAIL", "CREATE", "UPDATE", "SOFT_DELETE", "FORCE_DELETE"];
    readonly USER: readonly ["LIST", "DETAIL", "CREATE", "UPDATE", "SOFT_DELETE", "FORCE_DELETE"];
    readonly APP_CONFIG: readonly ["LIST", "DETAIL", "CREATE", "UPDATE"];
};
export declare const ROLE_PERMISSIONS: {
    readonly AUTH: readonly ["LOGIN_CMS", "LOGIN_WEB"];
    readonly ROLE: readonly ["LIST", "DETAIL", "CREATE", "UPDATE", "SOFT_DELETE", "FORCE_DELETE"];
    readonly USER: readonly ["LIST", "DETAIL", "CREATE", "UPDATE", "SOFT_DELETE", "FORCE_DELETE"];
    readonly APP_CONFIG: readonly ["LIST", "DETAIL", "CREATE", "UPDATE"];
};
export type BasePermissionResource = keyof typeof BASE_ROLE_PERMISSIONS;
export type RolePermissions = Record<string, string[]>;
export declare const mergeRolePermissionCatalog: (extraPermissions?: GenericRolePermissions) => Record<string, string[]>;
export declare const isValidRolePermissions: (value: unknown) => value is RolePermissions;
