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
import { CreateUserDto, ListUsersDto, UpdateUserDto } from './user.contract';
import { UserService } from './user.service';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(LibAuthGuard)
@Controller('v1/users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @RequirePermission('USER', 'LIST')
  @ApiOperation({ summary: 'List users with pagination' })
  findAll(@Query() query: ListUsersDto) {
    return this.userService.findAll(query);
  }

  @Get(':id')
  @RequirePermission('USER', 'DETAIL')
  @ApiOperation({ summary: 'Get user detail' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.findDetail(id);
  }

  @Post()
  @RequirePermission('USER', 'CREATE')
  @ApiOperation({ summary: 'Create user with role' })
  create(@Body() dto: CreateUserDto) {
    return this.userService.createAdminUser(dto);
  }

  @Patch(':id')
  @RequirePermission('USER', 'UPDATE')
  @ApiOperation({ summary: 'Update user status/role/profile' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.updateUser(id, dto);
  }

  @Delete(':id')
  @RequirePermission('USER', 'SOFT_DELETE')
  @ApiOperation({ summary: 'Soft delete user' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.softDelete(id);
  }
}
