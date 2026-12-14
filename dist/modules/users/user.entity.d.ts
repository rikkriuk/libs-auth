import { Optional } from 'sequelize';
import { Model } from 'sequelize-typescript';
import { Authentication } from '../auth/auth.entity';
import { Role } from '../roles/role.entity';
interface UserAttributes {
    id: string;
    username: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    phone: string | null;
    meta: Record<string, unknown>;
    roleId: string;
    status: string;
    createdAt?: Date;
    updatedAt?: Date;
    deletedAt?: Date | null;
}
type UserCreationAttributes = Optional<UserAttributes, 'id' | 'firstName' | 'lastName' | 'phone' | 'meta' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export declare class User extends Model<UserAttributes, UserCreationAttributes> {
    id: string;
    username: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    phone: string | null;
    meta: Record<string, unknown>;
    roleId: string;
    role: Role;
    status: string;
    authentications: Authentication[];
}
export {};
