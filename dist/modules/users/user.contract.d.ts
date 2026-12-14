import { DefaultFindAllDto } from '../../contracts/default-find-all.contract';
export declare enum UserStatus {
    ACTIVE = "ACTIVE",
    INACTIVE = "INACTIVE",
    SUSPENDED = "SUSPENDED"
}
export declare class ListUsersDto extends DefaultFindAllDto {
    status?: UserStatus;
}
export declare class UpdateUserDto {
    firstName?: string;
    lastName?: string;
    status?: UserStatus;
    roleId?: string;
}
export declare class CreateUserDto {
    email: string;
    username: string;
    password: string;
    firstName?: string;
    lastName?: string;
    roleId: string;
}
