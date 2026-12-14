import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { RequirePermission } from '../../decorators/require-permission.decorator';
import { LibAuthGuard } from '../../guards/lib-auth.guard';
import { CreateRoleDto, ListRolesDto, UpdateRoleDto } from './role.contract';
import { RoleService } from './role.service';

@ApiTags('Roles')
@ApiBearerAuth()
@UseGuards(LibAuthGuard)
@Controller('v1/roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get('permissions/catalog')
  @RequirePermission('ROLE', 'LIST')
  @ApiOperation({ summary: 'Get merged RBAC resource & permission catalog' })
  getPermissionsCatalog() {
    return this.roleService.getPermissionsCatalog();
  }

  @Get()
  @RequirePermission('ROLE', 'LIST')
  @ApiOperation({ summary: 'List roles with pagination' })
  findAll(@Query() query: ListRolesDto) {
    return this.roleService.findAll(query);
  }

  @Get(':id')
  @RequirePermission('ROLE', 'DETAIL')
  @ApiOperation({ summary: 'Get role detail' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.roleService.findById(id);
  }

  @Post()
  @RequirePermission('ROLE', 'CREATE')
  @ApiOperation({ summary: 'Create a role' })
  create(@Body() dto: CreateRoleDto) {
    return this.roleService.create(dto);
  }

  @Patch(':id')
  @RequirePermission('ROLE', 'UPDATE')
  @ApiOperation({ summary: 'Update a role' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.roleService.update(id, dto);
  }

  @Delete(':id')
  @RequirePermission('ROLE', 'SOFT_DELETE')
  @ApiOperation({ summary: 'Soft delete a role' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.roleService.softDelete(id);
  }
}
