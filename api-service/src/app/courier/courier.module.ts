import { Module } from '@nestjs/common';
import { CourierController } from './courier.controller';
import { CourierService } from './courier.service';
import { CourierOwnershipGuard } from './guards/courier-ownership.guard';
import { CommonModule } from '../common/common.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [CommonModule, AuthModule],
  controllers: [CourierController],
  providers: [CourierService, CourierOwnershipGuard],
  exports: [CourierService],
})
export class CourierModule {}
