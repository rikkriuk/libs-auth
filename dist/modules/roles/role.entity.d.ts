import { Optional } from 'sequelize';
import { Model } from 'sequelize-typescript';
import { RoleType } from './role.contract';
import { User } from '../users/user.entity';
import type { RolePermissions } from './role.permissions';
interface RoleAttributes {
    id: string;
    name: string;
    description: string | null;
    permissions: RolePermissions;
    status: RoleType;
    isCanDeleted: boolean;
}
type RoleCreationAttributes = Optional<RoleAttributes, 'id' | 'description' | 'status' | 'isCanDeleted'>;
export declare class Role extends Model<RoleAttributes, RoleCreationAttributes> implements RoleAttributes {
    id: string;
    name: string;
    description: string | null;
    permissions: RolePermissions;
    status: RoleType;
    isCanDeleted: boolean;
    users: User[];
}
export {};
