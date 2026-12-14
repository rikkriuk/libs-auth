import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/sequelize';
import * as bcrypt from 'bcrypt';
import { Op } from 'sequelize';
import type { FindAllResult } from '../../contracts/default-find-all.contract';
import { Authentication } from '../auth/auth.entity';
import { Role } from '../roles/role.entity';
import type {
  CreateUserDto,
  ListUsersDto,
  UpdateUserDto,
} from './user.contract';
import { User } from './user.entity';

@Injectable()
export class UserService {
  constructor(
    @InjectModel(User) private readonly userModel: typeof User,
    @InjectModel(Role) private readonly roleModel: typeof Role,
    @InjectModel(Authentication)
    private readonly authModel: typeof Authentication,
  ) {}

  async findByEmail(email: string) {
    return this.userModel.findOne({
      where: { email: email.trim().toLowerCase() },
    });
  }

  async findByUsername(username: string) {
    return this.userModel.findOne({
      where: { username: username.trim() },
    });
  }

  async findById(id: string) {
    return this.userModel.findByPk(id);
  }

  async findAll(query: ListUsersDto): Promise<FindAllResult<User>> {
    const where = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.search
        ? {
            [Op.or]: [
              { firstName: { [Op.iLike]: `%${query.search}%` } },
              { lastName: { [Op.iLike]: `%${query.search}%` } },
              { username: { [Op.iLike]: `%${query.search}%` } },
              { email: { [Op.iLike]: `%${query.search}%` } },
            ],
          }
        : {}),
    };

    const { rows, count } = await this.userModel.findAndCountAll({
      where,
      include: [{ model: Role, attributes: ['id', 'name', 'status'] }],
      attributes: [
        'id',
        'username',
        'firstName',
        'lastName',
        'email',
        'phone',
        'roleId',
        'status',
        'createdAt',
      ],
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

  async findDetail(id: string) {
    const user = await this.userModel.findByPk(id, {
      include: [
        { model: Role, attributes: ['id', 'name', 'permissions', 'status'] },
      ],
      attributes: [
        'id',
        'username',
        'firstName',
        'lastName',
        'email',
        'phone',
        'roleId',
        'status',
        'meta',
        'createdAt',
      ],
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return user;
  }

  async createAdminUser(dto: CreateUserDto) {
    const email = dto.email.trim().toLowerCase();
    const username = dto.username.trim();

    const [role, existing] = await Promise.all([
      this.roleModel.findByPk(dto.roleId),
      this.userModel.findOne({
        where: { [Op.or]: [{ email }, { username }] },
      }),
    ]);

    if (!role) {
      throw new NotFoundException('Role not found');
    }
    if (existing) {
      throw new ConflictException('Email or username already exists');
    }

    const sequelize = this.userModel.sequelize;
    if (!sequelize) {
      throw new Error('Database connection is unavailable.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    return sequelize.transaction(async (transaction) => {
      const user = await this.userModel.create(
        {
          username,
          email,
          firstName: dto.firstName?.trim() || null,
          lastName: dto.lastName?.trim() || null,
          roleId: role.id,
          status: 'ACTIVE',
        },
        { transaction },
      );

      await this.authModel.create(
        {
          userId: user.id,
          method: 'email-password',
          passwordHash,
          isPasswordExpired: false,
          verifiedAt: new Date(),
          blockedAt: null,
        },
        { transaction },
      );

      return {
        id: user.id,
        username: user.username,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        roleId: user.roleId,
        status: user.status,
      };
    });
  }

  async updateUser(id: string, dto: UpdateUserDto) {
    const user = await this.userModel.findByPk(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    if (dto.roleId) {
      const role = await this.roleModel.findByPk(dto.roleId);
      if (!role) {
        throw new NotFoundException('Role not found');
      }
      user.roleId = dto.roleId;
    }
    if (dto.firstName !== undefined) {
      user.firstName = dto.firstName.trim() || null;
    }
    if (dto.lastName !== undefined) {
      user.lastName = dto.lastName.trim() || null;
    }
    if (dto.status !== undefined) {
      user.status = dto.status;
    }

    return user.save();
  }

  async softDelete(id: string) {
    const user = await this.userModel.findByPk(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    await user.destroy();
    return { message: 'User deleted successfully' };
  }
}
