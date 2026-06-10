import { BaseEntity } from '../../common/entities/base.entity';

export class CourierEntity extends BaseEntity {
  externalId: string;
  fullName: string;
  phone: string | null;
  email: string | null;
  vehicleType: string | null;
  licensePlate: string | null;
  city: string | null;
  district: string | null;
  status: string;
  rejectionReason: string | null;
  approvedAt: Date | null;
  rejectedAt: Date | null;
  isOnline: boolean;
  createdAt: Date;
  ownerEmail: string | null;
  ownerPhone: string | null;
  orderCount: number;

  constructor(partial: Partial<any>, relations?: { user?: any; orderCount?: number }) {
    super(partial);
    Object.assign(this, partial);
    this.externalId = partial.externalId ?? null;
    this.ownerEmail = relations?.user?.email ?? null;
    this.ownerPhone = relations?.user?.phone ?? null;
    this.orderCount = relations?.orderCount ?? 0;
  }
}
