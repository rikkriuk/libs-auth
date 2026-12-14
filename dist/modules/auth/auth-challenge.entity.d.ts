import { Optional } from 'sequelize';
import { Model } from 'sequelize-typescript';
import { User } from '../users/user.entity';
export declare enum AuthChallengeType {
    EmailVerification = "EMAIL_VERIFICATION"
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
type AuthChallengeCreationAttributes = Optional<AuthChallengeAttributes, 'id' | 'attempts' | 'consumedAt' | 'createdAt' | 'updatedAt'>;
export declare class AuthChallenge extends Model<AuthChallengeAttributes, AuthChallengeCreationAttributes> {
    id: string;
    userId: string;
    user: User;
    type: AuthChallengeType;
    codeHash: string;
    expiresAt: Date;
    attempts: number;
    consumedAt: Date | null;
    createdAt: Date;
}
export {};
