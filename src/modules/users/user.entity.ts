import { Optional } from 'sequelize';
import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  HasMany,
  Model,
  Table,
} from 'sequelize-typescript';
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

type UserCreationAttributes = Optional<
  UserAttributes,
  | 'id'
  | 'firstName'
  | 'lastName'
  | 'phone'
  | 'meta'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

@Table({
  tableName: 'users',
  paranoid: true,
})
export class User extends Model<UserAttributes, UserCreationAttributes> {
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
  declare username: string;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
  })
  declare firstName: string | null;

  @Column({
    type: DataType.STRING(100),
    allowNull: true,
  })
  declare lastName: string | null;

  @Column({
    type: DataType.STRING(180),
    allowNull: false,
    unique: true,
  })
  declare email: string;

  @Column({
    type: DataType.STRING(40),
    allowNull: true,
    unique: true,
  })
  declare phone: string | null;

  @Column({
    type: DataType.JSONB,
    allowNull: false,
    defaultValue: {},
  })
  declare meta: Record<string, unknown>;

  @ForeignKey(() => Role)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare roleId: string;

  @BelongsTo(() => Role)
  role!: Role;

  @Column({
    type: DataType.STRING(30),
    allowNull: false,
    defaultValue: 'ACTIVE',
  })
  declare status: string;

  @HasMany(() => Authentication, 'userId')
  authentications!: Authentication[];
}
