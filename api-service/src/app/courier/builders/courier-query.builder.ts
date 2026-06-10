import { QueryBuilder } from '../../common/builders/query.builder';
import { Prisma } from '@prisma/client';

export class CourierQueryBuilder extends QueryBuilder<Prisma.CourierWhereInput> {
  withStatus(status?: string): this {
    if (status) {
      this.where = {
        ...this.where,
        status: status as any,
      };
    }
    return this;
  }

  withSearch(search?: string): this {
    if (search) {
      this.where = {
        ...this.where,
        OR: [
          { fullName: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { email: { contains: search, mode: 'insensitive' } },
        ],
      };
    }
    return this;
  }

  withDateRange(fromDate?: string, toDate?: string): this {
    if (fromDate || toDate) {
      this.where = {
        ...this.where,
        createdAt: {
          ...(fromDate ? { gte: new Date(fromDate) } : {}),
          ...(toDate ? { lte: new Date(toDate) } : {}),
        },
      };
    }
    return this;
  }
}
