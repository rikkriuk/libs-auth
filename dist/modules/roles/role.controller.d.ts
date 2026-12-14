import { CreateRoleDto, ListRolesDto, UpdateRoleDto } from './role.contract';
import { RoleService } from './role.service';
export declare class RoleController {
    private readonly roleService;
    constructor(roleService: RoleService);
    getPermissionsCatalog(): Record<string, string[]>;
    findAll(query: ListRolesDto): Promise<import("../..").FindAllResult<import("./role.entity").Role>>;
    findOne(id: string): Promise<import("./role.entity").Role>;
    create(dto: CreateRoleDto): Promise<import("./role.entity").Role>;
    update(id: string, dto: UpdateRoleDto): Promise<import("./role.entity").Role>;
    remove(id: string): Promise<{
        message: string;
    }>;
}
