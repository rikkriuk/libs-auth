import { DefaultFindAllDto } from '../../contracts/default-find-all.contract';
import type { RolePermissions } from './role.permissions';
export declare enum RoleType {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE"
}
export declare class ListRolesDto extends DefaultFindAllDto {
}
export declare class CreateRoleDto {
    name: string;
    description?: string;
    permissions: RolePermissions;
    status?: RoleType;
    isCanDeleted?: boolean;
}
export declare class UpdateRoleDto {
    name?: string;
    description?: string;
    permissions?: RolePermissions;
    status?: RoleType;
}
