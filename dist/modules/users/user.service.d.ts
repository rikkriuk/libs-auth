import type { FindAllResult } from '../../contracts/default-find-all.contract';
import { Authentication } from '../auth/auth.entity';
import { Role } from '../roles/role.entity';
import type { CreateUserDto, ListUsersDto, UpdateUserDto } from './user.contract';
import { User } from './user.entity';
export declare class UserService {
    private readonly userModel;
    private readonly roleModel;
    private readonly authModel;
    constructor(userModel: typeof User, roleModel: typeof Role, authModel: typeof Authentication);
    findByEmail(email: string): Promise<User | null>;
    findByUsername(username: string): Promise<User | null>;
    findById(id: string): Promise<User | null>;
    findAll(query: ListUsersDto): Promise<FindAllResult<User>>;
    findDetail(id: string): Promise<User>;
    createAdminUser(dto: CreateUserDto): Promise<{
        id: string;
        username: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
        roleId: string;
        status: string;
    }>;
    updateUser(id: string, dto: UpdateUserDto): Promise<User>;
    softDelete(id: string): Promise<{
        message: string;
    }>;
}
