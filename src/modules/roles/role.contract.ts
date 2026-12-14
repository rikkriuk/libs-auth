import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import { DefaultFindAllDto } from '../../contracts/default-find-all.contract';
import type { RolePermissions } from './role.permissions';

export enum RoleType {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export class ListRolesDto extends DefaultFindAllDto {}

export class CreateRoleDto {
  @ApiProperty({ example: 'Editor' })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @ApiPropertyOptional({ example: 'Can manage content & inquiries' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiProperty({
    example: { AUTH: ['LOGIN_WEB'], CONTENT: ['LIST', 'DETAIL', 'UPDATE'] },
  })
  @IsObject()
  permissions!: RolePermissions;

  @ApiPropertyOptional({ enum: RoleType, default: RoleType.ACTIVE })
  @IsOptional()
  @IsEnum(RoleType)
  status?: RoleType;

  @ApiPropertyOptional({ default: true })
  @IsOptional()
  @IsBoolean()
  isCanDeleted?: boolean;
}

export class UpdateRoleDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsObject()
  permissions?: RolePermissions;

  @ApiPropertyOptional({ enum: RoleType })
  @IsOptional()
  @IsEnum(RoleType)
  status?: RoleType;
}
