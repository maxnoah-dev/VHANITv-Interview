import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { Prisma } from '@prisma/client';
import {
  PRODUCT_MESSAGES,
  COMMON_MESSAGES,
} from '../common/constants/messages.constant';
import { StorageService } from '../common/services/storage.service';
import { toLocalizedJson } from '../common/utils/localization.util';
import { PRODUCT_CONSTANTS } from '../common/constants/product.constant';
import { PRIMITIVE_TYPES } from '../common/constants/common.constant';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PaginatedResult } from '../common/interfaces/paginated-result.interface';
import { ApprovalStatus } from '@prisma/client';

export interface ProductQueryParams extends PaginationDto {
  status?: string;
  search?: string;
  category?: string;
  merchantId?: string;
}

@Injectable()
export class ProductService {
  constructor(
    private prisma: PrismaService,
    private storageService: StorageService,
  ) {}

  async create(
    createProductDto: CreateProductDto,
    userId: number,
    files?: Array<Express.Multer.File>,
  ) {
    const merchantExternalId = createProductDto.merchantId;

    if (!merchantExternalId) {
      throw new BadRequestException(COMMON_MESSAGES.MERCHANT_ID_REQUIRED);
    }

    const merchant = await this.prisma.merchant.findFirst({
      where: { externalId: merchantExternalId },
    });

    if (!merchant) {
      throw new NotFoundException(COMMON_MESSAGES.INVALID_MERCHANT_ID);
    }

    if (merchant.approvalStatus !== ApprovalStatus.APPROVED) {
      throw new ForbiddenException(
        'You can only create products for an approved merchant',
      );
    }

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        OR: [
          { merchantId: merchant.id },
          {
            role: { scope: 'PLATFORM' as any, name: 'PLATFORM_ADMIN' },
          },
        ],
      },
      include: { role: true },
    });

    if (userRoles.length === 0) {
      throw new ForbiddenException(
        'You do not have permission to create products for this merchant',
      );
    }

    const imageUrls: string[] = [];
    if (files && files.length > 0) {
      for (const file of files) {
        const url = await this.storageService.uploadFile(
          file,
          PRODUCT_CONSTANTS.STORAGE_FOLDER,
        );
        imageUrls.push(url);
      }
    }

    const nameJson = toLocalizedJson(createProductDto.name);
    const descJson = createProductDto.description
      ? toLocalizedJson(createProductDto.description)
      : Prisma.JsonNull;

    const metaObj = createProductDto.metadata || {};

    if (imageUrls.length > 0) {
      (metaObj as any)[PRODUCT_CONSTANTS.METADATA.IMAGES] = imageUrls;
      if (!(metaObj as any)[PRODUCT_CONSTANTS.METADATA.THUMBNAIL]) {
        (metaObj as any)[PRODUCT_CONSTANTS.METADATA.THUMBNAIL] = imageUrls[0];
      }
    }

    const metaJson = metaObj as unknown as Prisma.InputJsonValue;

    return this.prisma.product.create({
      data: {
        sku: createProductDto.sku,
        price: createProductDto.price as any,
        stock: createProductDto.stock ?? 0,
        merchantId: merchant.id,
        name: nameJson,
        description: descJson,
        metadata: metaJson,
        isActive: createProductDto.isActive ?? true,
      },
    });
  }

  async findAllPublic(query: ProductQueryParams): Promise<PaginatedResult<any>> {
    const { page = 1, limit = 20, search, category } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      isActive: true,
    };

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category) {
      where.metadata = {
        path: ['category'],
        equals: category,
      } as any;
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          merchant: {
            select: {
              externalId: true,
              name: true,
              logoUrl: true,
              isAcceptingOrders: true,
              averageRating: true,
              city: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        lastPage: Math.ceil(total / limit),
        limit,
      },
    };
  }

  async findAllByMerchant(
    merchantExternalId: string,
    paginationDto: ProductQueryParams,
  ): Promise<PaginatedResult<any>> {
    const merchant = await this.prisma.merchant.findFirst({
      where: { externalId: merchantExternalId },
    });

    if (!merchant) {
      throw new NotFoundException(COMMON_MESSAGES.INVALID_MERCHANT_ID);
    }

    const { page = 1, limit = 10, status } = paginationDto;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      merchantId: merchant.id,
    };

    if (status === 'active') {
      where.isActive = true;
    } else if (status === 'inactive') {
      where.isActive = false;
    }

    const [data, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {},
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        lastPage: Math.ceil(total / limit),
        limit,
      },
    };
  }

  async findOne(externalId: string) {
    const product = await this.prisma.product.findUnique({
      where: { externalId },
      include: {
        merchant: {
          select: {
            externalId: true,
            name: true,
            logoUrl: true,
            isAcceptingOrders: true,
            averageRating: true,
            city: true,
            approvalStatus: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
    }

    return product;
  }

  async findOnePublic(externalId: string) {
    const product = await this.prisma.product.findFirst({
      where: { externalId, isActive: true },
      include: {
        merchant: {
          select: {
            externalId: true,
            name: true,
            logoUrl: true,
            isAcceptingOrders: true,
            averageRating: true,
            city: true,
            approvalStatus: true,
          },
        },
      },
    });

    if (!product) {
      throw new NotFoundException(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
    }

    return product;
  }

  async update(
    externalId: string,
    updateProductDto: UpdateProductDto,
    userId: number,
  ) {
    const product = await this.prisma.product.findUnique({
      where: { externalId },
      include: { merchant: true },
    });

    if (!product) {
      throw new NotFoundException(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
    }

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        OR: [
          { merchantId: product.merchantId },
          {
            role: { scope: 'PLATFORM' as any, name: 'PLATFORM_ADMIN' },
          },
        ],
      },
      include: { role: true },
    });

    if (userRoles.length === 0) {
      throw new ForbiddenException(PRODUCT_MESSAGES.PERMISSION_DENIED_MODIFICATION);
    }

    const { name, description, metadata, ...rest } = updateProductDto;

    const data: Prisma.ProductUpdateInput = {
      ...rest,
    };

    if (name) {
      data.name = toLocalizedJson(name) as any;
    }
    if (description) {
      data.description = toLocalizedJson(description) as any;
    }
    if (metadata) {
      const merged = { ...(product.metadata as object || {}), ...metadata };
      data.metadata = merged as Prisma.InputJsonValue;
    }

    return this.prisma.product.update({
      where: { externalId },
      data,
    });
  }

  async remove(externalId: string, userId: number) {
    const product = await this.prisma.product.findUnique({
      where: { externalId },
    });

    if (!product) {
      throw new NotFoundException(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
    }

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        OR: [
          { merchantId: product.merchantId },
          {
            role: { scope: 'PLATFORM' as any, name: 'PLATFORM_ADMIN' },
          },
        ],
      },
      include: { role: true },
    });

    if (userRoles.length === 0) {
      throw new ForbiddenException(
        'You do not have permission to delete this product',
      );
    }

    return this.prisma.product.update({
      where: { externalId },
      data: { isActive: false },
    });
  }

  async toggleStatus(externalId: string, userId: number, isActive: boolean) {
    const product = await this.prisma.product.findUnique({
      where: { externalId },
    });

    if (!product) {
      throw new NotFoundException(PRODUCT_MESSAGES.PRODUCT_NOT_FOUND);
    }

    const userRoles = await this.prisma.userRole.findMany({
      where: {
        userId,
        OR: [
          { merchantId: product.merchantId },
          {
            role: { scope: 'PLATFORM' as any, name: 'PLATFORM_ADMIN' },
          },
        ],
      },
    });

    if (userRoles.length === 0) {
      throw new ForbiddenException(
        'You do not have permission to modify this product',
      );
    }

    return this.prisma.product.update({
      where: { externalId },
      data: { isActive },
    });
  }
}
