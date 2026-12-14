import { Optional } from 'sequelize';
import {
  BelongsTo,
  Column,
  DataType,
  ForeignKey,
  Model,
  Table,
} from 'sequelize-typescript';
import { User } from '../users/user.entity';

interface AuthenticationAttributes {
  id: string;
  userId: string;
  method: string;
  passwordHash: string;
  isPasswordExpired: boolean;
  verifiedAt?: Date | null;
  blockedAt?: Date | null;
  resetTokenHash?: string | null;
  resetTokenExpiresAt?: Date | null;
  passwordChangedAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
  deletedAt?: Date | null;
}

type AuthenticationCreationAttributes = Optional<
  AuthenticationAttributes,
  | 'id'
  | 'verifiedAt'
  | 'blockedAt'
  | 'resetTokenHash'
  | 'resetTokenExpiresAt'
  | 'passwordChangedAt'
  | 'createdAt'
  | 'updatedAt'
  | 'deletedAt'
>;

@Table({
  tableName: 'authentications',
  paranoid: true,
})
export class Authentication extends Model<
  AuthenticationAttributes,
  AuthenticationCreationAttributes
> {
  @Column({
    type: DataType.UUID,
    primaryKey: true,
    allowNull: false,
    defaultValue: DataType.UUIDV4,
  })
  declare id: string;

  @ForeignKey(() => User)
  @Column({
    type: DataType.UUID,
    allowNull: false,
  })
  declare userId: string;

  @BelongsTo(() => User)
  user!: User;

  @Column({
    allowNull: false,
    type: DataType.ENUM('email-password'),
    defaultValue: 'email-password',
  })
  declare method: string;

  @Column({
    allowNull: false,
    type: DataType.STRING,
  })
  declare passwordHash: string;

  @Column({
    allowNull: false,
    defaultValue: false,
  })
  declare isPasswordExpired: boolean;

  @Column({
    allowNull: true,
    type: DataType.DATE,
  })
  declare verifiedAt: Date | null;

  @Column({
    allowNull: true,
    type: DataType.DATE,
  })
  declare blockedAt: Date | null;

  @Column({
    allowNull: true,
    type: DataType.STRING,
  })
  declare resetTokenHash: string | null;

  @Column({
    allowNull: true,
    type: DataType.DATE,
  })
  declare resetTokenExpiresAt: Date | null;

  @Column({
    allowNull: true,
    type: DataType.DATE,
  })
  declare passwordChangedAt: Date | null;

  @Column({
    allowNull: true,
    type: DataType.DATE,
  })
  declare deletedAt: Date | null;
}
