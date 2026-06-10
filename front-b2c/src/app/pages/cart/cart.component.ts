import { Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CartService } from '../../shared/services/cart.service';
import { Product } from '../../shared/interfaces/product.interface';

@Component({
  imports: [RouterModule],
  selector: 'app-cart',
  template: `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 class="text-3xl font-bold text-gray-900 mb-8">Giỏ hàng</h1>

      @if (cartService.items().length === 0) {
        <div class="text-center py-20 bg-white rounded-xl border border-gray-200">
          <svg class="w-20 h-20 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
          </svg>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">Giỏ hàng trống</h3>
          <p class="text-gray-500 mb-6">Hãy thêm sản phẩm vào giỏ hàng</p>
          <a routerLink="/products"
             class="inline-block bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-6 rounded-lg transition">
            Khám phá sản phẩm
          </a>
        </div>
      } @else {
        <div class="space-y-4">
          @for (item of cartService.items(); track item.product.externalId) {
            <div class="bg-white rounded-xl border border-gray-200 p-4 flex gap-4 items-center">
              <!-- Product Image -->
              <a [routerLink]="['/products', item.product.externalId]">
                <div class="w-24 h-24 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0">
                  @if (getProductImage(item.product); as img) {
                    <img [src]="img" [alt]="getProductName(item.product)"
                         class="w-full h-full object-cover" />
                  } @else {
                    <div class="w-full h-full flex items-center justify-center">
                      <svg class="w-10 h-10 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                              d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                      </svg>
                    </div>
                  }
                </div>
              </a>

              <!-- Product Info -->
              <div class="flex-1 min-w-0">
                <a [routerLink]="['/products', item.product.externalId]"
                   class="font-semibold text-gray-900 hover:text-orange-500 transition line-clamp-2">
                  {{ getProductName(item.product) }}
                </a>
                @if (item.product.merchant) {
                  <p class="text-sm text-gray-500 mt-0.5">{{ item.product.merchant.name }}</p>
                }
                <p class="text-lg font-bold text-orange-600 mt-1">
                  {{ formatPrice(item.selectedPrice) }}
                </p>
              </div>

              <!-- Quantity Controls -->
              <div class="flex items-center gap-2">
                <button
                  (click)="updateQty(item.product.externalId, item.quantity - 1)"
                  class="w-8 h-8 border border-gray-300 rounded-lg flex items-center justify-center hover:bg-gray-100 transition text-gray-600">
                  −
                </button>
                <span class="w-10 text-center font-medium">{{ item.quantity }}</span>
                <button
                  (click)="updateQty(item.product.externalId, item.quantity + 1)"
                  [disabled]="item.quantity >= item.product.stock"
                  class="w-8 h-8 border border-gray-300 rounded-lg flex items-center justify-center hover:bg-gray-100 transition text-gray-600 disabled:opacity-50">
                  +
                </button>
              </div>

              <!-- Subtotal -->
              <div class="text-right min-w-[100px]">
                <p class="font-bold text-gray-900">
                  {{ formatPrice(item.selectedPrice * item.quantity) }}
                </p>
                <button
                  (click)="removeItem(item.product.externalId)"
                  class="text-xs text-red-500 hover:text-red-600 mt-1 transition">
                  Xóa
                </button>
              </div>
            </div>
          }
        </div>

        <!-- Order Summary -->
        <div class="bg-white rounded-xl border border-gray-200 p-6 mt-6">
          <div class="flex items-center justify-between mb-4">
            <span class="text-gray-600">Tổng sản phẩm:</span>
            <span class="font-medium">{{ cartService.itemCount() }} sản phẩm</span>
          </div>
          <div class="flex items-center justify-between mb-6 pt-4 border-t border-gray-200">
            <span class="text-lg font-bold text-gray-900">Tổng cộng:</span>
            <span class="text-2xl font-bold text-orange-600">
              {{ formatPrice(cartService.totalAmount()) }}
            </span>
          </div>

          @if (placingOrder()) {
            <button disabled class="w-full bg-orange-400 text-white font-semibold py-3 px-6 rounded-lg flex items-center justify-center gap-2 cursor-not-allowed">
              <span class="animate-spin">⟳</span> Đang xử lý...
            </button>
          } @else if (orderSuccess()) {
            <div class="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
              <p class="text-green-700 font-semibold">✓ Đặt hàng thành công!</p>
              <a routerLink="/orders"
                 class="text-orange-500 hover:underline text-sm mt-2 inline-block">
                Xem đơn hàng của bạn →
              </a>
            </div>
          } @else {
            <button
              (click)="placeOrder()"
              class="w-full bg-orange-500 hover:bg-orange-600 text-white font-semibold py-3 px-6 rounded-lg transition">
              Đặt hàng ngay
            </button>
          }

          @if (orderError()) {
            <p class="text-red-500 text-sm mt-3 text-center">{{ orderError() }}</p>
          }
        </div>
      }
    </div>
  `,
  styles: [],
})
export class CartComponent {
  protected readonly cartService = inject(CartService);
  protected readonly placingOrder = signal(false);
  protected readonly orderSuccess = signal(false);
  protected readonly orderError = signal<string | null>(null);

  updateQty(externalId: string, qty: number): void {
    this.cartService.updateQuantity(externalId, qty);
  }

  removeItem(externalId: string): void {
    this.cartService.removeItem(externalId);
  }

  placeOrder(): void {
    this.placingOrder.set(true);
    this.orderError.set(null);

    this.cartService.placeOrder().subscribe({
      next: () => {
        this.placingOrder.set(false);
        this.orderSuccess.set(true);
      },
      error: (err) => {
        this.placingOrder.set(false);
        const msg = err?.error?.message || 'Đặt hàng thất bại. Vui lòng thử lại.';
        this.orderError.set(msg);
      },
    });
  }

  getProductName(p: Product): string {
    if (typeof p.name === 'string') return p.name;
    return (p.name as any)?.vi || (p.name as any)?.en || 'Sản phẩm';
  }

  getProductImage(p: Product): string | null {
    const meta = p.metadata;
    if (meta?.thumbnail) return meta.thumbnail as string;
    if (meta?.images?.length) return meta.images[0];
    return null;
  }

  formatPrice(price: number): string {
    return `${price.toLocaleString('vi-VN')} ₫`;
  }
}
