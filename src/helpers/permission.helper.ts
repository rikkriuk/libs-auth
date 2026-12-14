import type {
  GenericRolePermissions,
  PermissionRequirement,
} from '../types/auth.types';

export const hasPermission = (
  permissions: GenericRolePermissions | undefined,
  requirement: PermissionRequirement,
): boolean => {
  if (!permissions) return false;
  const actions = permissions[requirement.resource];
  if (!Array.isArray(actions)) return false;
  return actions.includes(requirement.action);
};

export const hasAnyPermission = (
  permissions: GenericRolePermissions | undefined,
  requirements: PermissionRequirement[],
): boolean => requirements.some((req) => hasPermission(permissions, req));
