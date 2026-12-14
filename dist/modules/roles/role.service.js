"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleService = void 0;
const common_1 = require("@nestjs/common");
const sequelize_1 = require("@nestjs/sequelize");
const sequelize_2 = require("sequelize");
const auth_constants_1 = require("../../constants/auth.constants");
const role_contract_1 = require("./role.contract");
const role_entity_1 = require("./role.entity");
const role_permissions_1 = require("./role.permissions");
let RoleService = class RoleService {
    roleModel;
    options;
    constructor(roleModel, options) {
        this.roleModel = roleModel;
        this.options = options;
    }
    getPermissionsCatalog() {
        return (0, role_permissions_1.mergeRolePermissionCatalog)(this.options?.extraPermissions);
    }
    async findAll(query) {
        const { rows, count } = await this.roleModel.findAndCountAll({
            where: query.search
                ? {
                    [sequelize_2.Op.or]: [
                        { name: { [sequelize_2.Op.iLike]: `%${query.search}%` } },
                        { description: { [sequelize_2.Op.iLike]: `%${query.search}%` } },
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
    async findById(id) {
        const role = await this.roleModel.findByPk(id);
        if (!role) {
            throw new common_1.NotFoundException('Role not found');
        }
        return role;
    }
    async create(dto) {
        if (!(0, role_permissions_1.isValidRolePermissions)(dto.permissions)) {
            throw new common_1.BadRequestException('Invalid permissions structure');
        }
        const existing = await this.roleModel.findOne({
            where: { name: dto.name.trim() },
        });
        if (existing) {
            throw new common_1.ConflictException('Role name already exists');
        }
        return this.roleModel.create({
            name: dto.name.trim(),
            description: dto.description?.trim() || null,
            permissions: dto.permissions,
            status: dto.status ?? role_contract_1.RoleType.ACTIVE,
            isCanDeleted: dto.isCanDeleted ?? true,
        });
    }
    async update(id, dto) {
        const role = await this.findById(id);
        if (dto.permissions && !(0, role_permissions_1.isValidRolePermissions)(dto.permissions)) {
            throw new common_1.BadRequestException('Invalid permissions structure');
        }
        if (dto.name && dto.name.trim() !== role.name) {
            const conflict = await this.roleModel.findOne({
                where: { name: dto.name.trim(), id: { [sequelize_2.Op.ne]: id } },
            });
            if (conflict) {
                throw new common_1.ConflictException('Role name already exists');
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
            if (!role.isCanDeleted && dto.status === role_contract_1.RoleType.INACTIVE) {
                throw new common_1.ForbiddenException('Protected system role cannot be deactivated');
            }
            role.status = dto.status;
        }
        return role.save();
    }
    async softDelete(id) {
        const role = await this.findById(id);
        if (!role.isCanDeleted) {
            throw new common_1.ForbiddenException('Protected system role cannot be deleted');
        }
        await role.destroy();
        return { message: 'Role deleted successfully' };
    }
};
exports.RoleService = RoleService;
exports.RoleService = RoleService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, sequelize_1.InjectModel)(role_entity_1.Role)),
    __param(1, (0, common_1.Optional)()),
    __param(1, (0, common_1.Inject)(auth_constants_1.LIBS_AUTH_OPTIONS_TOKEN)),
    __metadata("design:paramtypes", [Object, Object])
], RoleService);
//# sourceMappingURL=role.service.js.map