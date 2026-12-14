import { Optional } from 'sequelize';
import { Column, DataType, HasMany, Model, Table } from 'sequelize-typescript';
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

type RoleCreationAttributes = Optional<
  RoleAttributes,
  'id' | 'description' | 'status' | 'isCanDeleted'
>;

@Table({
  tableName: 'roles',
  paranoid: true,
})
export class Role
  extends Model<RoleAttributes, RoleCreationAttributes>
  implements RoleAttributes
{
  @Column({
    type: DataType.UUID,
    defaultValue: DataType.UUIDV4,
    primaryKey: true,
    allowNull: false,
  })
  declare id: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: false,
    unique: true,
  })
  declare name: string;

  @Column({
    type: DataType.STRING(255),
    allowNull: true,
  })
  declare description: string | null;

  @Column({
    allowNull: false,
    type: DataType.JSONB,
  })
  declare permissions: RolePermissions;

  @Column({
    type: DataType.ENUM(...Object.values(RoleType)),
    allowNull: false,
    defaultValue: RoleType.ACTIVE,
  })
  declare status: RoleType;

  @Column({
    type: DataType.BOOLEAN,
    allowNull: false,
    defaultValue: true,
  })
  declare isCanDeleted: boolean;

  @HasMany(() => User, 'roleId')
  users!: User[];
}
