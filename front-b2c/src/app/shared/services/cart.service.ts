import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import {
  CartItem,
  Product,
  CreateOrderRequest,
  OrderResponse,
} from '../interfaces/product.interface';

export const CART_STORAGE_KEY = 'b2c_cart';

@Injectable({ providedIn: 'root' })
export class CartService {
  private readonly http = inject(HttpClient);
  private readonly orderUrl = '/api/orders';

  private readonly _items = signal<CartItem[]>(this.loadFromStorage());

  readonly items = this._items.asReadonly();
  readonly itemCount = computed(() =>
    this._items().reduce((sum, item) => sum + item.quantity, 0)
  );
  readonly totalAmount = computed(() =>
    this._items().reduce(
      (sum, item) => sum + item.selectedPrice * item.quantity,
      0
    )
  );

  addToCart(product: Product, quantity: number = 1): void {
    const price =
      typeof product.price === 'string'
        ? parseFloat(product.price)
        : product.price;

    const existing = this._items().find(
      (i) => i.product.externalId === product.externalId
    );

    if (existing) {
      this._items.update((items) =>
        items.map((i) =>
          i.product.externalId === product.externalId
            ? { ...i, quantity: i.quantity + quantity }
            : i
        )
      );
    } else {
      this._items.update((items) => [
        ...items,
        { product, quantity, selectedPrice: price },
      ]);
    }

    this.saveToStorage();
  }

  updateQuantity(externalId: string, quantity: number): void {
    if (quantity <= 0) {
      this.removeItem(externalId);
      return;
    }
    this._items.update((items) =>
      items.map((i) =>
        i.product.externalId === externalId ? { ...i, quantity } : i
      )
    );
    this.saveToStorage();
  }

  removeItem(externalId: string): void {
    this._items.update((items) =>
      items.filter((i) => i.product.externalId !== externalId)
    );
    this.saveToStorage();
  }

  clearCart(): void {
    this._items.set([]);
    this.saveToStorage();
  }

  placeOrder(notes?: string): Observable<OrderResponse> {
    const items: CreateOrderRequest['items'] = this._items().map((item) => ({
      productExternalId: item.product.externalId,
      quantity: item.quantity,
      priceAtOrder: item.selectedPrice,
    }));

    const payload: CreateOrderRequest = { items, notes };

    return this.http.post<OrderResponse>(this.orderUrl, payload).pipe(
      tap(() => this.clearCart())
    );
  }

  private loadFromStorage(): CartItem[] {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  private saveToStorage(): void {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(this._items()));
    } catch {
      // Storage quota exceeded or unavailable
    }
  }
}
