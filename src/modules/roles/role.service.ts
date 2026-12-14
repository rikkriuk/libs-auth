import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import { Op } from 'sequelize';
import { LIBS_AUTH_OPTIONS_TOKEN } from '../../constants/auth.constants';
import type { FindAllResult } from '../../contracts/default-find-all.contract';
import type { LibsAuthModuleOptions } from '../../types/auth.types';
import {
  CreateRoleDto,
  ListRolesDto,
  RoleType,
  UpdateRoleDto,
} from './role.contract';
import { Role } from './role.entity';
import {
  isValidRolePermissions,
  mergeRolePermissionCatalog,
} from './role.permissions';

@Injectable()
export class RoleService {
  constructor(
    @InjectModel(Role) private readonly roleModel: typeof Role,
    @Optional()
    @Inject(LIBS_AUTH_OPTIONS_TOKEN)
    private readonly options?: LibsAuthModuleOptions,
  ) {}

  getPermissionsCatalog() {
    return mergeRolePermissionCatalog(this.options?.extraPermissions);
  }

  async findAll(query: ListRolesDto): Promise<FindAllResult<Role>> {
    const { rows, count } = await this.roleModel.findAndCountAll({
      where: query.search
        ? {
            [Op.or]: [
              { name: { [Op.iLike]: `%${query.search}%` } },
              { description: { [Op.iLike]: `%${query.search}%` } },
            ],
          }
        : undefined,
      order: [['createdAt', 'DESC']],
      limit: query.limit,
      offset: query.offset,
    });

    return {
      items: rows,
      total: count,
      limit: query.limit,
      offset: query.offset,
    };
  }

  async findById(id: string) {
    const role = await this.roleModel.findByPk(id);
    if (!role) {
      throw new NotFoundException('Role not found');
    }
    return role;
  }

  async create(dto: CreateRoleDto) {
    if (!isValidRolePermissions(dto.permissions)) {
      throw new BadRequestException('Invalid permissions structure');
    }
    const existing = await this.roleModel.findOne({
      where: { name: dto.name.trim() },
    });
    if (existing) {
      throw new ConflictException('Role name already exists');
    }

    return this.roleModel.create({
      name: dto.name.trim(),
      description: dto.description?.trim() || null,
      permissions: dto.permissions,
      status: dto.status ?? RoleType.ACTIVE,
      isCanDeleted: dto.isCanDeleted ?? true,
    });
  }

  async update(id: string, dto: UpdateRoleDto) {
    const role = await this.findById(id);

    if (dto.permissions && !isValidRolePermissions(dto.permissions)) {
      throw new BadRequestException('Invalid permissions structure');
    }
    if (dto.name && dto.name.trim() !== role.name) {
      const conflict = await this.roleModel.findOne({
        where: { name: dto.name.trim(), id: { [Op.ne]: id } },
      });
      if (conflict) {
        throw new ConflictException('Role name already exists');
      }
      role.name = dto.name.trim();
    }
    if (dto.description !== undefined) {
      role.description = dto.description.trim() || null;
    }
    if (dto.permissions !== undefined) {
      role.permissions = dto.permissions;
    }
    if (dto.status !== undefined) {
      if (!role.isCanDeleted && dto.status === RoleType.INACTIVE) {
        throw new ForbiddenException(
          'Protected system role cannot be deactivated',
        );
      }
      role.status = dto.status;
    }

    return role.save();
  }

  async softDelete(id: string) {
    const role = await this.findById(id);
    if (!role.isCanDeleted) {
      throw new ForbiddenException('Protected system role cannot be deleted');
    }
    await role.destroy();
    return { message: 'Role deleted successfully' };
  }
}
