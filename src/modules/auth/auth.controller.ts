import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../decorators/current-user.decorator';
import { Public } from '../../decorators/public.decorator';
import { AllowInactiveRole } from '../../decorators/require-permission.decorator';
import { LibAuthGuard } from '../../guards/lib-auth.guard';
import { RateLimit, RateLimitGuard } from '../../guards/rate-limit.guard';
import type { AuthenticatedUser } from '../../types/auth.types';
import {
  ChangePasswordDto,
  DeleteAccountDto,
  ForgotPasswordDto,
  LoginUserDto,
  RefreshTokenDto,
  RegisterUserDto,
  ResendEmailVerificationDto,
  ResetPasswordDto,
  UpdateProfileDto,
  VerifyEmailDto,
} from './auth.contract';
import { AuthService } from './auth.service';

const LOGIN_RATE_LIMIT = { limit: 20, windowSeconds: 300 };

@ApiTags('Auth')
@UseGuards(RateLimitGuard)
@Controller('v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Get('health')
  @Public()
  @ApiOperation({ summary: 'Health check for libs-auth module' })
  health() {
    return {
      status: 'ok',
      module: '@rikkriuk/libs-auth',
      timestamp: new Date().toISOString(),
    };
  }

  @Public()
  @Post('login')
  @RateLimit(LOGIN_RATE_LIMIT)
  @ApiOperation({ summary: 'Login user with email and password' })
  loginUser(@Body() data: LoginUserDto) {
    return this.authService.loginUser(data.email, data.password);
  }

  @Public()
  @Post('signin')
  @RateLimit(LOGIN_RATE_LIMIT)
  @ApiOperation({ summary: 'Sign in alias' })
  signInUser(@Body() data: LoginUserDto) {
    return this.authService.loginUser(data.email, data.password);
  }

  @Public()
  @Post('cms/login')
  @RateLimit(LOGIN_RATE_LIMIT)
  @ApiOperation({
    summary: 'Login CMS/Admin user requiring AUTH.LOGIN_CMS permission',
  })
  loginCmsUser(@Body() data: LoginUserDto) {
    return this.authService.loginCmsUser(data.email, data.password);
  }

  @Public()
  @Post('register')
  @RateLimit({ limit: 10, windowSeconds: 3600 })
  @ApiOperation({ summary: 'Register user and send 6-digit OTP email' })
  registerCustomer(@Body() data: RegisterUserDto) {
    return this.authService.registerCustomer(data);
  }

  @Public()
  @Post('verify-email')
  @RateLimit({ limit: 20, windowSeconds: 600 })
  @ApiOperation({ summary: 'Verify user email address with OTP code' })
  verifyEmail(@Body() data: VerifyEmailDto) {
    return this.authService.verifyEmail(data.email, data.code);
  }

  @Public()
  @Post('resend-otp')
  @RateLimit({ limit: 5, windowSeconds: 600 })
  @ApiOperation({ summary: 'Resend email verification OTP code' })
  resendEmailVerification(@Body() data: ResendEmailVerificationDto) {
    return this.authService.resendEmailVerification(data.email);
  }

  @Public()
  @Post('forgot-password')
  @RateLimit({ limit: 5, windowSeconds: 900 })
  @ApiOperation({ summary: 'Request password reset link/token' })
  forgotPassword(@Body() data: ForgotPasswordDto) {
    return this.authService.forgotPassword(data.email);
  }

  @Public()
  @Post('reset-password')
  @RateLimit({ limit: 10, windowSeconds: 900 })
  @ApiOperation({ summary: 'Reset password using token' })
  resetPassword(@Body() data: ResetPasswordDto) {
    return this.authService.resetPassword(data.resetToken, data.newPassword);
  }

  @Public()
  @Post('refresh-token')
  @RateLimit({ limit: 60, windowSeconds: 60 })
  @ApiOperation({ summary: 'Refresh JWT access token' })
  refreshToken(@Body() data: RefreshTokenDto) {
    return this.authService.refreshToken(data.refreshToken);
  }

  @Public()
  @Post('cms/refresh-token')
  @RateLimit({ limit: 60, windowSeconds: 60 })
  @ApiOperation({ summary: 'Refresh CMS JWT access token' })
  refreshCmsToken(@Body() data: RefreshTokenDto) {
    return this.authService.refreshToken(data.refreshToken, 'LOGIN_CMS');
  }

  @Get('me')
  @UseGuards(LibAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user claims' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @Get('profile')
  @UseGuards(LibAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get authenticated user profile' })
  getProfile(@CurrentUser() user: AuthenticatedUser) {
    return this.authService.getProfile(user.id);
  }

  @Patch('profile')
  @UseGuards(LibAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update user profile' })
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() data: UpdateProfileDto,
  ) {
    return this.authService.updateProfile(user.id, data);
  }

  @Post('change-password')
  @RateLimit({ limit: 10, windowSeconds: 900 })
  @UseGuards(LibAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change user password and issue fresh tokens' })
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() data: ChangePasswordDto,
  ) {
    return this.authService.changePassword(user.id, data);
  }

  @Post('delete-account')
  @RateLimit({ limit: 10, windowSeconds: 900 })
  @UseGuards(LibAuthGuard)
  @AllowInactiveRole()
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete authenticated account' })
  deleteAccount(
    @CurrentUser() user: AuthenticatedUser,
    @Body() data: DeleteAccountDto,
  ) {
    return this.authService.deleteAccount(user.id, data.password);
  }
}
