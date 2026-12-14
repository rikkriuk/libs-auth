import { SetMetadata } from '@nestjs/common';
import {
  ALLOW_INACTIVE_ROLE_KEY,
  ANY_REQUIRED_PERMISSION_KEY,
  REQUIRED_PERMISSION_KEY,
} from '../constants/auth.constants';
import type { PermissionRequirement } from '../types/auth.types';

export const RequirePermission = (resource: string, action: string) =>
  SetMetadata(REQUIRED_PERMISSION_KEY, {
    resource,
    action,
  } satisfies PermissionRequirement);

export const RequireAnyPermission = (...permissions: PermissionRequirement[]) =>
  SetMetadata(ANY_REQUIRED_PERMISSION_KEY, permissions);

export const AllowInactiveRole = () =>
  SetMetadata(ALLOW_INACTIVE_ROLE_KEY, true);
