import type { GenericRolePermissions } from '../../types/auth.types';

export const ROLE_USER_ID = 'b96b2590-06df-4afa-bf6d-312e96d07e35';
export const ROLE_SUPERADMIN_ID = 'e44ab868-2a58-4b7c-a448-b5547eca263a';

export const BASE_ROLE_PERMISSIONS = {
  AUTH: ['LOGIN_CMS', 'LOGIN_WEB'],
  ROLE: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE', 'FORCE_DELETE'],
  USER: ['LIST', 'DETAIL', 'CREATE', 'UPDATE', 'SOFT_DELETE', 'FORCE_DELETE'],
  APP_CONFIG: ['LIST', 'DETAIL', 'CREATE', 'UPDATE'],
} as const;

export const ROLE_PERMISSIONS = BASE_ROLE_PERMISSIONS;

export type BasePermissionResource = keyof typeof BASE_ROLE_PERMISSIONS;
export type RolePermissions = Record<string, string[]>;

export const mergeRolePermissionCatalog = (
  extraPermissions?: GenericRolePermissions,
): Record<string, string[]> => {
  const merged: Record<string, string[]> = {};
  for (const [res, actions] of Object.entries(BASE_ROLE_PERMISSIONS)) {
    merged[res] = [...actions];
  }
  if (extraPermissions) {
    for (const [res, actions] of Object.entries(extraPermissions)) {
      const existing = new Set(merged[res] ?? []);
      actions.forEach((a) => existing.add(a));
      merged[res] = Array.from(existing);
    }
  }
  return merged;
};

export const isValidRolePermissions = (
  value: unknown,
): value is RolePermissions => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }
  return Object.entries(value).every(([resource, actions]) => {
    if (!resource || !Array.isArray(actions)) {
      return false;
    }
    return actions.every(
      (action) => typeof action === 'string' && action.length > 0,
    );
  });
};
