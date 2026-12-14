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

export enum AuthChallengeType {
  EmailVerification = 'EMAIL_VERIFICATION',
}

interface AuthChallengeAttributes {
  id: string;
  userId: string;
  type: AuthChallengeType;
  codeHash: string;
  expiresAt: Date;
  attempts: number;
  consumedAt: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

type AuthChallengeCreationAttributes = Optional<
  AuthChallengeAttributes,
  'id' | 'attempts' | 'consumedAt' | 'createdAt' | 'updatedAt'
>;

@Table({
  tableName: 'auth_challenges',
})
export class AuthChallenge extends Model<
  AuthChallengeAttributes,
  AuthChallengeCreationAttributes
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
    type: DataType.STRING(60),
    allowNull: false,
  })
  declare type: AuthChallengeType;

  @Column({
    type: DataType.STRING,
    allowNull: false,
  })
  declare codeHash: string;

  @Column({
    type: DataType.DATE,
    allowNull: false,
  })
  declare expiresAt: Date;

  @Column({
    type: DataType.INTEGER,
    allowNull: false,
    defaultValue: 0,
  })
  declare attempts: number;

  @Column({
    type: DataType.DATE,
    allowNull: true,
  })
  declare consumedAt: Date | null;

  declare createdAt: Date;
}
