import { Test, TestingModule } from '@nestjs/testing';
import { CourierService } from '../courier.service';
import { PrismaService } from '../../prisma.service';
import { JwtService } from '@nestjs/jwt';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { CourierStatus } from '@prisma/client';

describe('CourierService', () => {
  let service: CourierService;
  let prismaService: jest.Mocked<PrismaService>;

  const mockPrismaService = {
    courier: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    courierOtp: {
      count: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    role: {
      findUnique: jest.fn(),
    },
    userRole: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CourierService,
        { provide: PrismaService, useValue: mockPrismaService },
        { provide: JwtService, useValue: {} },
      ],
    }).compile();

    service = module.get<CourierService>(CourierService);
    prismaService = module.get(PrismaService);
    jest.clearAllMocks();
  });

  describe('approve', () => {
    const adminId = 1;
    const courierExternalId = 'ext-123';
    const courierId = 10;

    it('should approve a pending courier successfully', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue({
        id: courierId,
        externalId: courierExternalId,
        status: CourierStatus.PENDING,
        userId: 5,
      });
      mockPrismaService.courier.update.mockResolvedValue({
        id: courierId,
        status: CourierStatus.APPROVED,
      });
      mockPrismaService.role.findUnique.mockResolvedValue({ id: 3 });
      mockPrismaService.userRole.findFirst.mockResolvedValue(null);
      mockPrismaService.userRole.create.mockResolvedValue({});

      const result = await service.approve(adminId, courierExternalId);

      expect(result.status).toBe(CourierStatus.APPROVED);
      expect(result.message).toBe('Courier approved successfully');
      expect(mockPrismaService.courier.update).toHaveBeenCalledWith({
        where: { id: courierId },
        data: expect.objectContaining({
          status: CourierStatus.APPROVED,
          approvedBy: adminId,
        }),
      });
    });

    it('should return idempotent response when courier already approved', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue({
        id: courierId,
        status: CourierStatus.APPROVED,
      });

      const result = await service.approve(adminId, courierExternalId);

      expect(result.message).toBe('Courier is already approved');
      expect(mockPrismaService.courier.update).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when approving rejected courier', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue({
        id: courierId,
        status: CourierStatus.REJECTED,
      });

      await expect(service.approve(adminId, courierExternalId)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw NotFoundException when courier not found', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue(null);

      await expect(service.approve(adminId, courierExternalId)).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('reject', () => {
    const adminId = 1;
    const courierExternalId = 'ext-456';
    const courierId = 20;

    it('should reject a pending courier with reason', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue({
        id: courierId,
        status: CourierStatus.PENDING,
      });
      mockPrismaService.courier.update.mockResolvedValue({
        id: courierId,
        status: CourierStatus.REJECTED,
      });

      const result = await service.reject(adminId, courierExternalId, 'Invalid vehicle documents provided');

      expect(result.status).toBe(CourierStatus.REJECTED);
      expect(result.reason).toBe('Invalid vehicle documents provided');
    });

    it('should throw BadRequestException when reason is too short', async () => {
      await expect(
        service.reject(adminId, courierExternalId, 'short'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when courier is not pending', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue({
        id: courierId,
        status: CourierStatus.APPROVED,
      });

      await expect(
        service.reject(adminId, courierExternalId, 'Need to reject for some reason'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw NotFoundException when courier not found', async () => {
      mockPrismaService.courier.findFirst.mockResolvedValue(null);

      await expect(
        service.reject(adminId, courierExternalId, 'Courier does not exist anymore'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated courier list', async () => {
      const mockCouriers = [
        { id: 1, fullName: 'John Doe', phone: '0912345678', status: CourierStatus.PENDING, user: { email: 'john@test.com' }, _count: { orders: 5 } },
      ];

      mockPrismaService.$transaction.mockResolvedValue([mockCouriers, 1]);

      const result = await service.findAll({ status: 'PENDING', page: '1', limit: '10' });

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });

    it('should use default pagination when not provided', async () => {
      mockPrismaService.$transaction.mockResolvedValue([[], 0]);

      const result = await service.findAll({});

      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
    });
  });
});
