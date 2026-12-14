import { Optional } from 'sequelize';
import { Model } from 'sequelize-typescript';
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
type AuthenticationCreationAttributes = Optional<AuthenticationAttributes, 'id' | 'verifiedAt' | 'blockedAt' | 'resetTokenHash' | 'resetTokenExpiresAt' | 'passwordChangedAt' | 'createdAt' | 'updatedAt' | 'deletedAt'>;
export declare class Authentication extends Model<AuthenticationAttributes, AuthenticationCreationAttributes> {
    id: string;
    userId: string;
    user: User;
    method: string;
    passwordHash: string;
    isPasswordExpired: boolean;
    verifiedAt: Date | null;
    blockedAt: Date | null;
    resetTokenHash: string | null;
    resetTokenExpiresAt: Date | null;
    passwordChangedAt: Date | null;
    deletedAt: Date | null;
}
export {};
