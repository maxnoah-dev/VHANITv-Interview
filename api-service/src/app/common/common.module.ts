import { Module, Global } from '@nestjs/common';
import { StorageService } from './services/storage.service';
import { PrismaService } from '../prisma.service';

@Global()
@Module({
  providers: [StorageService, PrismaService],
  exports: [StorageService, PrismaService],
})
export class CommonModule {}
