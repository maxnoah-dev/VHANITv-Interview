import { Injectable, NotFoundException, ConflictException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { JwtService } from '@nestjs/jwt';
import { CourierStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { CreateCourierDto } from './dto/create-courier.dto';
import { CourierQueryDto, CourierListResponse } from './dto/courier-query.dto';
import { CourierQueryBuilder } from './builders/courier-query.builder';
import { CourierEntity } from './entities/courier.entity';
import { REQUEST_MESSAGES } from '../common/constants/messages.constant';

@Injectable()
export class CourierService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  // ---- OTP Registration Flow ----

  async requestOtp(phone: string) {
    const attemptsCount = await this.prisma.courierOtp.count({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
    });

    if (attemptsCount >= 5) {
      throw new ConflictException(
        'Too many OTP requests. Please try again after 15 minutes.',
      );
    }

    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    const otpHash = await bcrypt.hash(code, 10);

    await this.prisma.courierOtp.create({
      data: {
        phone,
        otpHash,
        expiresAt,
      },
    });

    if (process.env.NODE_ENV !== 'production') {
      console.log(`[OTP-DEBUG] Courier OTP for ${phone}: ${code}`);
    }

    return { message: 'OTP sent successfully' };
  }

  async verifyOtpAndRegister(userId: number, phone: string, code: string, fullName: string, vehicleType: string) {
    const latestOtp = await this.prisma.courierOtp.findFirst({
      where: {
        phone,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestOtp) {
      throw new BadRequestException('No OTP found or OTP expired');
    }

    const attemptsCount = await this.prisma.courierOtp.count({
      where: {
        phone,
        createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) },
      },
    });

    if (attemptsCount >= 10) {
      throw new ConflictException('Too many failed attempts. Please request a new OTP.');
    }

    const isValid = await bcrypt.compare(code, latestOtp.otpHash);
    if (!isValid) {
      throw new BadRequestException('Invalid OTP code');
    }

    const existingCourier = await this.prisma.courier.findFirst({
      where: { OR: [{ phone }, { userId }] },
    });

    if (existingCourier) {
      throw new ConflictException('Courier already registered with this phone or user');
    }

    const courier = await this.prisma.courier.create({
      data: {
        userId,
        fullName,
        phone,
        vehicleType,
        status: CourierStatus.PENDING,
      },
    });

    await this.prisma.courierOtp.update({
      where: { id: latestOtp.id },
      data: { courierId: courier.id },
    });

    return {
      message: 'Courier registration submitted successfully. Pending admin approval.',
      courierId: courier.externalId,
      status: courier.status,
    };
  }

  // ---- Admin Management ----

  async findAll(query: CourierQueryDto): Promise<CourierListResponse<CourierEntity>> {
    const take = parseInt(query.limit ?? '10', 10);
    const page = parseInt(query.page ?? '1', 10);
    const skip = (page - 1) * take;

    const where = new CourierQueryBuilder()
      .withStatus(query.status)
      .withSearch(query.search)
      .withDateRange(query.fromDate, query.toDate)
      .build();

    const [items, total] = await this.prisma.$transaction([
      this.prisma.courier.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { email: true, username: true, phone: true },
          },
          _count: {
            select: { orders: true },
          },
        },
      }),
      this.prisma.courier.count({ where }),
    ]);

    return {
      data: items.map(
        (item) =>
          new CourierEntity(item, {
            user: item.user,
            orderCount: item._count.orders,
          }),
      ),
      total,
      page,
      limit: take,
    };
  }

  async findByExternalId(externalId: string) {
    const courier = await this.prisma.courier.findFirst({
      where: { externalId },
      include: {
        user: {
          select: { email: true, username: true, phone: true },
        },
      },
    });

    if (!courier) {
      throw new NotFoundException(REQUEST_MESSAGES.NOT_FOUND('Courier'));
    }

    return courier;
  }

  async approve(adminUserId: number, externalId: string) {
    const courier = await this.prisma.courier.findFirst({
      where: { externalId },
    });

    if (!courier) {
      throw new NotFoundException(REQUEST_MESSAGES.NOT_FOUND('Courier'));
    }

    if (courier.status === CourierStatus.APPROVED) {
      return { message: 'Courier is already approved', status: courier.status };
    }

    if (courier.status === CourierStatus.REJECTED) {
      throw new BadRequestException('Cannot approve a rejected courier. Please register a new account.');
    }

    const updated = await this.prisma.courier.update({
      where: { id: courier.id },
      data: {
        status: CourierStatus.APPROVED,
        approvedAt: new Date(),
        approvedBy: adminUserId,
      },
    });

    const courierRole = await this.prisma.role.findUnique({
      where: { name: 'COURIER' },
    });

    if (courierRole) {
      const existingUserRole = await this.prisma.userRole.findFirst({
        where: {
          userId: courier.userId,
          roleId: courierRole.id,
        },
      });

      if (!existingUserRole) {
        await this.prisma.userRole.create({
          data: {
            userId: courier.userId,
            roleId: courierRole.id,
          },
        });
      }
    }

    return { message: 'Courier approved successfully', status: updated.status };
  }

  async reject(adminUserId: number, externalId: string, reason: string) {
    if (!reason || reason.trim().length < 10) {
      throw new BadRequestException('Rejection reason must be at least 10 characters');
    }

    const courier = await this.prisma.courier.findFirst({
      where: { externalId },
    });

    if (!courier) {
      throw new NotFoundException(REQUEST_MESSAGES.NOT_FOUND('Courier'));
    }

    if (courier.status !== CourierStatus.PENDING) {
      throw new BadRequestException(`Cannot reject a courier with status: ${courier.status}`);
    }

    const updated = await this.prisma.courier.update({
      where: { id: courier.id },
      data: {
        status: CourierStatus.REJECTED,
        rejectionReason: reason,
        rejectedAt: new Date(),
        rejectedBy: adminUserId,
      },
    });

    return { message: 'Courier rejected', status: updated.status, reason };
  }

  // ---- Courier Self Management ----

  async updateProfile(courierUserId: number, userId: number, data: Partial<CreateCourierDto>) {
    const courier = await this.prisma.courier.findFirst({
      where: { userId: courierUserId },
    });

    if (!courier) {
      throw new NotFoundException(REQUEST_MESSAGES.NOT_FOUND('Courier'));
    }

    if (courier.userId !== userId) {
      throw new ForbiddenException('You can only update your own profile');
    }

    return this.prisma.courier.update({
      where: { id: courier.id },
      data: {
        fullName: data.fullName ?? courier.fullName,
        vehicleType: data.vehicleType ?? courier.vehicleType,
        licensePlate: data.licensePlate,
        city: data.city,
        district: data.district,
      },
    });
  }

  async getMyProfile(userId: number) {
    const courier = await this.prisma.courier.findFirst({
      where: { userId },
      include: {
        _count: { select: { orders: true } },
      },
    });

    if (!courier) {
      throw new NotFoundException(REQUEST_MESSAGES.NOT_FOUND('Courier'));
    }

    return courier;
  }

  async softDelete(externalId: string, userId: number) {
    const courier = await this.prisma.courier.findFirst({
      where: { externalId },
    });

    if (!courier) {
      throw new NotFoundException(REQUEST_MESSAGES.NOT_FOUND('Courier'));
    }

    if (courier.userId !== userId) {
      throw new ForbiddenException('You can only delete your own account');
    }

    await this.prisma.courier.update({
      where: { id: courier.id },
      data: { deletedAt: new Date() },
    });

    return { message: 'Courier account deleted' };
  }
}
