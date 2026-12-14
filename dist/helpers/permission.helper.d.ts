import type { GenericRolePermissions, PermissionRequirement } from '../types/auth.types';
export declare const hasPermission: (permissions: GenericRolePermissions | undefined, requirement: PermissionRequirement) => boolean;
export declare const hasAnyPermission: (permissions: GenericRolePermissions | undefined, requirements: PermissionRequirement[]) => boolean;
