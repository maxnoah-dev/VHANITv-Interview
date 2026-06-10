import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../shared/services/product.service';
import { Product } from '../../shared/interfaces/product.interface';

@Component({
  imports: [RouterModule],
  selector: 'app-home',
  template: `
    <!-- Hero Section -->
    <section class="bg-gradient-to-br from-orange-500 to-orange-600 text-white">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div class="max-w-2xl">
          <h1 class="text-4xl md:text-5xl font-bold mb-4 leading-tight">
            Giao hàng nhanh chóng,<br>đáng tin cậy mỗi ngày
          </h1>
          <p class="text-xl text-orange-100 mb-8">
            Khám phá hàng ngàn sản phẩm từ các cửa hàng địa phương. Đặt hàng dễ dàng, giao hàng tận nơi.
          </p>
          <div class="flex gap-4">
            <a routerLink="/products"
               class="bg-white text-orange-600 px-6 py-3 rounded-lg font-semibold hover:bg-orange-50 transition shadow-lg">
              Khám phá ngay
            </a>
            <a routerLink="/register/merchant"
               class="border-2 border-white text-white px-6 py-3 rounded-lg font-semibold hover:bg-white/10 transition">
              Đăng ký cửa hàng
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- Featured Products -->
    <section class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div class="flex items-center justify-between mb-8">
        <h2 class="text-2xl font-bold text-gray-900">Sản phẩm nổi bật</h2>
        <a routerLink="/products"
           class="text-orange-500 hover:text-orange-600 font-medium transition">
          Xem tất cả →
        </a>
      </div>

      @if (loading()) {
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
          @for (i of [1,2,3,4]; track i) {
            <div class="bg-white rounded-xl shadow-sm overflow-hidden animate-pulse">
              <div class="h-48 bg-gray-200"></div>
              <div class="p-4 space-y-3">
                <div class="h-4 bg-gray-200 rounded w-3/4"></div>
                <div class="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          }
        </div>
      } @else {
        <div class="grid grid-cols-2 md:grid-cols-4 gap-6">
          @for (product of featuredProducts(); track product.externalId) {
            <a [routerLink]="['/products', product.externalId]"
               class="group bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition border border-gray-100">
              <!-- Product Image -->
              <div class="aspect-square bg-gray-100 overflow-hidden relative">
                @if (getProductImage(product); as img) {
                  <img [src]="img" [alt]="getProductName(product)"
                       class="w-full h-full object-cover group-hover:scale-105 transition duration-300" />
                } @else {
                  <div class="w-full h-full flex items-center justify-center bg-gray-100">
                    <svg class="w-16 h-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                            d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                  </div>
                }
                @if (product.stock <= 0) {
                  <div class="absolute inset-0 bg-black/40 flex items-center justify-center">
                    <span class="bg-red-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      Hết hàng
                    </span>
                  </div>
                }
              </div>
              <!-- Product Info -->
              <div class="p-4">
                <h3 class="font-semibold text-gray-900 line-clamp-2 mb-1 group-hover:text-orange-500 transition">
                  {{ getProductName(product) }}
                </h3>
                @if (product.merchant) {
                  <p class="text-xs text-gray-500 mb-2">{{ product.merchant.name }}</p>
                }
                <p class="text-lg font-bold text-orange-600">
                  {{ formatPrice(product.price) }}
                </p>
              </div>
            </a>
          }
        </div>
      }
    </section>

    <!-- Categories Banner -->
    <section class="bg-gray-100 py-16">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 class="text-2xl font-bold text-gray-900 mb-8">Khám phá theo danh mục</h2>
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          @for (cat of categories; track cat.name) {
            <a [routerLink]="['/products']" [queryParams]="{ category: cat.code }"
               class="bg-white rounded-xl p-6 text-center hover:shadow-md transition border border-gray-100">
              <div class="text-4xl mb-3">{{ cat.icon }}</div>
              <p class="font-semibold text-gray-900">{{ cat.name }}</p>
            </a>
          }
        </div>
      </div>
    </section>
  `,
  styles: [],
})
export class HomeComponent implements OnInit {
  private readonly productService = inject(ProductService);

  readonly featuredProducts = signal<Product[]>([]);
  readonly loading = signal(true);

  readonly categories = [
    { name: 'Thực phẩm', code: 'food', icon: '🍜' },
    { name: 'Đồ uống', code: 'drinks', icon: '🥤' },
    { name: 'Bánh kẹo', code: 'snacks', icon: '🍪' },
    { name: 'Hàng tạp hóa', code: 'grocery', icon: '🛒' },
  ];

  ngOnInit(): void {
    this.productService.findAllPublic({ limit: 8 }).subscribe({
      next: (res) => {
        this.featuredProducts.set(res.data);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  getProductName(product: Product): string {
    if (typeof product.name === 'string') return product.name;
    return product.name?.vi || product.name?.en || 'Sản phẩm';
  }

  getProductImage(product: Product): string | null {
    const meta = product.metadata;
    if (meta?.thumbnail) return meta.thumbnail;
    if (meta?.images?.length) return meta.images[0];
    return null;
  }

  formatPrice(price: number | string): string {
    const val = typeof price === 'string' ? parseFloat(price) : price;
    return `${val.toLocaleString('vi-VN')} ₫`;
  }
}
