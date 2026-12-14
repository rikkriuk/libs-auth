import type { PermissionRequirement } from '../types/auth.types';
export declare const RequirePermission: (resource: string, action: string) => import("@nestjs/common").CustomDecorator<string>;
export declare const RequireAnyPermission: (...permissions: PermissionRequirement[]) => import("@nestjs/common").CustomDecorator<string>;
export declare const AllowInactiveRole: () => import("@nestjs/common").CustomDecorator<string>;
