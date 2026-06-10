import { Module } from '@nestjs/common';
import { CourierController } from './courier.controller';
import { CourierService } from './courier.service';
import { CourierOwnershipGuard } from './guards/courier-ownership.guard';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [CommonModule],
  controllers: [CourierController],
  providers: [CourierService, CourierOwnershipGuard],
  exports: [CourierService],
})
export class CourierModule {}
