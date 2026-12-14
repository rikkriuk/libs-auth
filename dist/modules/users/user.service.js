"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserService = void 0;
const common_1 = require("@nestjs/common");
const sequelize_1 = require("@nestjs/sequelize");
const bcrypt = __importStar(require("bcrypt"));
const sequelize_2 = require("sequelize");
const auth_entity_1 = require("../auth/auth.entity");
const role_entity_1 = require("../roles/role.entity");
const user_entity_1 = require("./user.entity");
let UserService = class UserService {
    userModel;
    roleModel;
    authModel;
    constructor(userModel, roleModel, authModel) {
        this.userModel = userModel;
        this.roleModel = roleModel;
        this.authModel = authModel;
    }
    async findByEmail(email) {
        return this.userModel.findOne({
            where: { email: email.trim().toLowerCase() },
        });
    }
    async findByUsername(username) {
        return this.userModel.findOne({
            where: { username: username.trim() },
        });
    }
    async findById(id) {
        return this.userModel.findByPk(id);
    }
    async findAll(query) {
        const where = {
            ...(query.status ? { status: query.status } : {}),
            ...(query.search
                ? {
                    [sequelize_2.Op.or]: [
                        { firstName: { [sequelize_2.Op.iLike]: `%${query.search}%` } },
                        { lastName: { [sequelize_2.Op.iLike]: `%${query.search}%` } },
                        { username: { [sequelize_2.Op.iLike]: `%${query.search}%` } },
                        { email: { [sequelize_2.Op.iLike]: `%${query.search}%` } },
                    ],
                }
                : {}),
        };
        const { rows, count } = await this.userModel.findAndCountAll({
            where,
            include: [{ model: role_entity_1.Role, attributes: ['id', 'name', 'status'] }],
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
    async findDetail(id) {
        const user = await this.userModel.findByPk(id, {
            include: [
                { model: role_entity_1.Role, attributes: ['id', 'name', 'permissions', 'status'] },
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
            throw new common_1.NotFoundException('User not found');
        }
        return user;
    }
    async createAdminUser(dto) {
        const email = dto.email.trim().toLowerCase();
        const username = dto.username.trim();
        const [role, existing] = await Promise.all([
            this.roleModel.findByPk(dto.roleId),
            this.userModel.findOne({
                where: { [sequelize_2.Op.or]: [{ email }, { username }] },
            }),
        ]);
        if (!role) {
            throw new common_1.NotFoundException('Role not found');
        }
        if (existing) {
            throw new common_1.ConflictException('Email or username already exists');
        }
        const sequelize = this.userModel.sequelize;
        if (!sequelize) {
            throw new Error('Database connection is unavailable.');
        }
        const passwordHash = await bcrypt.hash(dto.password, 10);
        return sequelize.transaction(async (transaction) => {
            const user = await this.userModel.create({
                username,
                email,
                firstName: dto.firstName?.trim() || null,
                lastName: dto.lastName?.trim() || null,
                roleId: role.id,
                status: 'ACTIVE',
            }, { transaction });
            await this.authModel.create({
                userId: user.id,
                method: 'email-password',
                passwordHash,
                isPasswordExpired: false,
                verifiedAt: new Date(),
                blockedAt: null,
            }, { transaction });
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
    async updateUser(id, dto) {
        const user = await this.userModel.findByPk(id);
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        if (dto.roleId) {
            const role = await this.roleModel.findByPk(dto.roleId);
            if (!role) {
                throw new common_1.NotFoundException('Role not found');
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
    async softDelete(id) {
        const user = await this.userModel.findByPk(id);
        if (!user) {
            throw new common_1.NotFoundException('User not found');
        }
        await user.destroy();
        return { message: 'User deleted successfully' };
    }
};
exports.UserService = UserService;
exports.UserService = UserService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, sequelize_1.InjectModel)(user_entity_1.User)),
    __param(1, (0, sequelize_1.InjectModel)(role_entity_1.Role)),
    __param(2, (0, sequelize_1.InjectModel)(auth_entity_1.Authentication)),
    __metadata("design:paramtypes", [Object, Object, Object])
], UserService);
//# sourceMappingURL=user.service.js.map