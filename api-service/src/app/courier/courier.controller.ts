import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CourierService } from './courier.service';
import {
  CourierQueryDto,
  RejectCourierDto,
  CourierRegistrationDto,
} from './dto/courier.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../common/guards/permissions.guard';
import { Permissions } from '../common/decorators/permissions.decorator';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';

@Controller('couriers')
export class CourierController {
  constructor(private readonly courierService: CourierService) {}

  // ---- Public OTP Flow ----
  @Post('otp/request')
  requestOtp(@Body('phone') phone: string) {
    return this.courierService.requestOtp(phone);
  }

  @UseGuards(JwtAuthGuard)
  @Post('register')
  register(
    @Request() req,
    @Body() dto: CourierRegistrationDto,
  ) {
    return this.courierService.verifyOtpAndRegister(
      req.user.userId,
      dto.phone,
      dto.code,
      dto.fullName,
      dto.vehicleType,
    );
  }

  // ---- Admin Management ----
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get()
  @Permissions('system:manage_users')
  findAll(@Query() query: CourierQueryDto) {
    return this.courierService.findAll(query);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Get(':id')
  @Permissions('system:manage_users')
  findOne(@Param('id') externalId: string) {
    return this.courierService.findByExternalId(externalId);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post(':id/approve')
  @Permissions('courier:approve')
  approve(@Request() req, @Param('id') externalId: string) {
    return this.courierService.approve(req.user.userId, externalId);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @Post(':id/reject')
  @Permissions('courier:reject')
  reject(
    @Request() req,
    @Param('id') externalId: string,
    @Body() dto: RejectCourierDto,
  ) {
    return this.courierService.reject(req.user.userId, externalId, dto.reason);
  }

  // ---- Courier Self Profile ----
  @UseGuards(JwtAuthGuard)
  @Get('me/profile')
  getMyProfile(@Request() req) {
    return this.courierService.getMyProfile(req.user.userId);
  }

  @UseGuards(JwtAuthGuard)
  @Patch('me/profile')
  updateMyProfile(@Request() req, @Body() body: any) {
    return this.courierService.updateProfile(req.user.userId, req.user.userId, body);
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id')
  softDelete(@Request() req, @Param('id') externalId: string) {
    return this.courierService.softDelete(externalId, req.user.userId);
  }
}
