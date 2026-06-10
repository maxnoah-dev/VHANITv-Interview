import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class OrderService {
  constructor(private prisma: PrismaService) {}

  async create(createOrderDto: CreateOrderDto, userId: number): Promise<any> {
    const { items } = createOrderDto;

    if (!items || items.length === 0) {
      throw new BadRequestException('Order must have at least one item');
    }

    const productExternalIds = items.map((i) => i.productExternalId);

    const products = await this.prisma.product.findMany({
      where: { externalId: { in: productExternalIds } },
    });

    if (products.length !== items.length) {
      throw new BadRequestException('One or more products not found');
    }

    const inactiveProducts = products.filter((p) => !p.isActive);
    if (inactiveProducts.length > 0) {
      throw new BadRequestException('Product(s) are no longer available');
    }

    const productMap = new Map(products.map((p) => [p.externalId, p]));
    let totalAmount = 0;
    let merchantId: number | null = null;

    for (const item of items) {
      const product = productMap.get(item.productExternalId);
      if (!product) {
        throw new NotFoundException(`Product ${item.productExternalId} not found`);
      }
      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for product ${item.productExternalId}`
        );
      }
      totalAmount += item.priceAtOrder * item.quantity;
      if (!merchantId) merchantId = product.merchantId;
    }

    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          userId,
          merchantId: merchantId!,
          totalAmount,
          status: 'pending',
          paymentStatus: 'pending',
          orderItems: {
            create: items.map((item) => {
              const product = productMap.get(item.productExternalId)!;
              const subtotal = item.priceAtOrder * item.quantity;
              return {
                productId: product.id,
                quantity: item.quantity,
                price: item.priceAtOrder,
                total: subtotal,
              };
            }),
          },
        },
        include: {
          orderItems: { include: { product: true } },
          merchant: { select: { externalId: true, name: true } },
        },
      });

      for (const item of items) {
        const product = productMap.get(item.productExternalId)!;
        await tx.product.update({
          where: { id: product.id },
          data: { stock: { decrement: item.quantity } },
        });
      }

      return created;
    });

    const responseItems = order.orderItems.map((item) => ({
      productExternalId: item.product.externalId,
      productName:
        typeof item.product.name === 'object' && item.product.name !== null
          ? (item.product.name as any).vi || (item.product.name as any).en || 'Product'
          : String(item.product.name),
      quantity: item.quantity ?? 0,
      priceAtOrder: Number(item.price),
      subtotal: Number(item.total),
    }));

    return {
      externalId: order.externalId,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      merchant: order.merchant,
      itemCount: responseItems.length,
      items: responseItems,
      createdAt: order.createdAt,
    };
  }

  async findAllByUser(
    userId: number,
    page: number = 1,
    limit: number = 10,
    status?: string,
  ): Promise<{ data: any[]; meta: { total: number; page: number; lastPage: number; limit: number } }> {
    const skip = (page - 1) * limit;

    const where: Prisma.OrderWhereInput = { userId };
    if (status) {
      where.status = status;
    }

    const [orders, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          orderItems: { include: { product: true } },
          merchant: { select: { externalId: true, name: true } },
        },
      }),
      this.prisma.order.count({ where }),
    ]);

    const data = orders.map((order) => ({
      externalId: order.externalId,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      merchant: order.merchant,
      itemCount: order.orderItems.length,
      items: order.orderItems.map((item) => ({
        productExternalId: item.product.externalId,
        productName:
          typeof item.product.name === 'object' && item.product.name !== null
            ? (item.product.name as any).vi || (item.product.name as any).en || 'Product'
            : String(item.product.name),
        quantity: item.quantity ?? 0,
        priceAtOrder: Number(item.price),
        subtotal: Number(item.total),
      })),
      createdAt: order.createdAt,
    }));

    return {
      data,
      meta: { total, page, lastPage: Math.ceil(total / limit), limit },
    };
  }

  async findOneByUser(externalId: string, userId: number): Promise<any> {
    const order = await this.prisma.order.findFirst({
      where: { externalId, userId },
      include: {
        orderItems: { include: { product: true } },
        merchant: { select: { externalId: true, name: true } },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    return {
      externalId: order.externalId,
      status: order.status,
      totalAmount: Number(order.totalAmount),
      merchant: order.merchant,
      itemCount: order.orderItems.length,
      items: order.orderItems.map((item) => ({
        productExternalId: item.product.externalId,
        productName:
          typeof item.product.name === 'object' && item.product.name !== null
            ? (item.product.name as any).vi || (item.product.name as any).en || 'Product'
            : String(item.product.name),
        quantity: item.quantity ?? 0,
        priceAtOrder: Number(item.price),
        subtotal: Number(item.total),
      })),
      createdAt: order.createdAt,
    };
  }
}
