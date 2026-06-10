/**
 * Courier interface for DataTable display
 */
export interface Courier {
  [key: string]: unknown;
  readonly id: string;
  readonly code: string;
  readonly fullName: string;
  readonly initials: string;
  readonly initialsColor: string;
  readonly phone: string | null;
  readonly email: string | null;
  readonly vehicleType: string;
  readonly licensePlate: string | null;
  readonly city: string | null;
  readonly district: string | null;
  readonly status: COURIER_STATUS;
  readonly rejectionReason: string | null;
  readonly isOnline: boolean;
  readonly createdAt: string;
  readonly ownerEmail: string | null;
  readonly ownerPhone: string | null;
  readonly orderCount: number;
}

/**
 * Courier API response (before mapping)
 */
export interface CourierApiResponse {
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
  isOnline: boolean;
  createdAt: string;
  ownerEmail: string | null;
  ownerPhone: string | null;
  orderCount: number;
}

/**
 * Courier list response
 */
export interface CourierListResponse {
  data: CourierApiResponse[];
  total: number;
  page: number;
  limit: number;
}

/**
 * Courier statistics
 */
export interface CourierStatistics {
  totalApproved: number;
  totalPending: number;
  totalRejected: number;
  totalOnline: number;
}

/**
 * Courier approval status enum
 */
export enum COURIER_STATUS {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

/**
 * Generate initials from courier name
 */
export function generateCourierInitials(name: string): string {
  if (!name) return '??';
  const words = name.trim().split(' ');
  if (words.length === 1) {
    return words[0].substring(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

/**
 * Generate consistent color based on courier name
 */
export function generateCourierInitialsColor(name: string): string {
  const colors = [
    '#FFE4E1', '#E6E6FA', '#F0FFF0', '#FFF0F5', '#F5F5DC',
    '#E0FFFF', '#FAFAD2', '#D8BFD8', '#FFDAB9', '#B0E0E6',
  ];

  if (!name) return colors[0];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }

  return colors[Math.abs(hash) % colors.length];
}

/**
 * Map vehicle type to display label
 */
export function mapVehicleType(type: string | null): string {
  if (!type) return 'Chưa cập nhật';

  const typeMap: Record<string, string> = {
    motorbike: 'Xe máy',
    car: 'Ô tô',
    bicycle: 'Xe đạp',
    bike: 'Xe máy',
  };

  return typeMap[type.toLowerCase()] ?? type;
}

/**
 * Map courier status to UI status
 */
export function mapCourierStatus(status: string): COURIER_STATUS {
  const statusMap: Record<string, COURIER_STATUS> = {
    [COURIER_STATUS.PENDING]: COURIER_STATUS.PENDING,
    [COURIER_STATUS.APPROVED]: COURIER_STATUS.APPROVED,
    [COURIER_STATUS.REJECTED]: COURIER_STATUS.REJECTED,
  };
  return statusMap[status] ?? COURIER_STATUS.PENDING;
}
