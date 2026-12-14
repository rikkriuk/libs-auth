import { CreateUserDto, ListUsersDto, UpdateUserDto } from './user.contract';
import { UserService } from './user.service';
export declare class UserController {
    private readonly userService;
    constructor(userService: UserService);
    findAll(query: ListUsersDto): Promise<import("../..").FindAllResult<import("./user.entity").User>>;
    findOne(id: string): Promise<import("./user.entity").User>;
    create(dto: CreateUserDto): Promise<{
        id: string;
        username: string;
        email: string;
        firstName: string | null;
        lastName: string | null;
        roleId: string;
        status: string;
    }>;
    update(id: string, dto: UpdateUserDto): Promise<import("./user.entity").User>;
    remove(id: string): Promise<{
        message: string;
    }>;
}
