export interface LocalizedString {
  vi: string;
  en?: string;
  ko?: string;
}

export interface ProductMerchantSummary {
  externalId: string;
  name: string;
  logoUrl?: string | null;
  isAcceptingOrders: boolean;
  averageRating: number;
  city?: string | null;
}

export interface Product {
  externalId: string;
  sku: string;
  name: LocalizedString | string;
  description: LocalizedString | string | null;
  price: number | string;
  stock: number;
  isActive: boolean;
  metadata?: {
    images?: string[];
    thumbnail?: string;
    category?: string;
    [key: string]: unknown;
  };
  merchant?: ProductMerchantSummary | null;
  createdAt: string;
  updatedAt?: string;
}

export interface ProductListResponse {
  data: Product[];
  meta: {
    total: number;
    page: number;
    lastPage: number;
    limit: number;
  };
}

export interface ProductQueryParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedPrice: number;
}

export interface CreateOrderRequest {
  items: Array<{
    productExternalId: string;
    quantity: number;
    priceAtOrder: number;
  }>;
  notes?: string;
}

export interface Order {
  externalId: string;
  status: string;
  totalAmount: number;
  itemCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface OrderResponse {
  externalId: string;
  status: string;
  totalAmount: number;
  items: OrderItem[];
  createdAt: string;
}

export interface OrderItem {
  productExternalId: string;
  productName: string;
  quantity: number;
  priceAtOrder: number;
  subtotal: number;
}
