import type { FindAllResult } from '../../contracts/default-find-all.contract';
import type { LibsAuthModuleOptions } from '../../types/auth.types';
import { CreateRoleDto, ListRolesDto, UpdateRoleDto } from './role.contract';
import { Role } from './role.entity';
export declare class RoleService {
    private readonly roleModel;
    private readonly options?;
    constructor(roleModel: typeof Role, options?: LibsAuthModuleOptions | undefined);
    getPermissionsCatalog(): Record<string, string[]>;
    findAll(query: ListRolesDto): Promise<FindAllResult<Role>>;
    findById(id: string): Promise<Role>;
    create(dto: CreateRoleDto): Promise<Role>;
    update(id: string, dto: UpdateRoleDto): Promise<Role>;
    softDelete(id: string): Promise<{
        message: string;
    }>;
}
