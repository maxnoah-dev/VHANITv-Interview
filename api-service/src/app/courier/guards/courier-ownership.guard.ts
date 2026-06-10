import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma.service';

@Injectable()
export class CourierOwnershipGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const user = request.user;

    if (!user) {
      throw new ForbiddenException('User not found in request');
    }

    const courier = await this.prisma.courier.findFirst({
      where: { externalId: request.params.id },
    });

    if (!courier) {
      throw new ForbiddenException('Courier not found');
    }

    if (courier.userId !== user.userId) {
      throw new ForbiddenException('You do not have permission to access this courier');
    }

    return true;
  }
}
