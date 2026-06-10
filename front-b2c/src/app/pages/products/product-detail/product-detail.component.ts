import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ProductService } from '../../../shared/services/product.service';
import { CartService } from '../../../shared/services/cart.service';
import { Product } from '../../../shared/interfaces/product.interface';

@Component({
  imports: [RouterModule],
  selector: 'app-product-detail',
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      @if (loading()) {
        <div class="animate-pulse">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div class="aspect-square bg-gray-200 rounded-xl"></div>
            <div class="space-y-4">
              <div class="h-8 bg-gray-200 rounded w-3/4"></div>
              <div class="h-4 bg-gray-200 rounded w-1/4"></div>
              <div class="h-6 bg-gray-200 rounded w-1/3"></div>
              <div class="h-20 bg-gray-200 rounded"></div>
            </div>
          </div>
        </div>
      } @else if (!product()) {
        <div class="text-center py-20">
          <h2 class="text-xl font-semibold text-gray-700">Sản phẩm không tìm thấy</h2>
          <a routerLink="/products" class="text-orange-500 hover:underline mt-4 inline-block">
            ← Quay lại danh sách
          </a>
        </div>
      } @else {
        <a routerLink="/products" class="text-orange-500 hover:underline mb-6 inline-flex items-center gap-1 text-sm">
          ← Quay lại danh sách
        </a>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-12">
          <!-- Image Gallery -->
          <div>
            <div class="aspect-square bg-gray-100 rounded-xl overflow-hidden border border-gray-200">
              @if (activeImage()) {
                <img [src]="activeImage()!" [alt]="getProductName(product()!)"
                     class="w-full h-full object-cover" />
              } @else {
                <div class="w-full h-full flex items-center justify-center">
                  <svg class="w-24 h-24 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              }
            </div>
            <!-- Thumbnails -->
            @if (allImages().length > 1) {
              <div class="flex gap-3 mt-4">
                @for (img of allImages(); track img; let i = $index) {
                  <button
                    (click)="setActiveImage(img)"
                    class="w-20 h-20 rounded-lg overflow-hidden border-2 transition"
                    [class.border-orange-500]="activeImage() === img"
                    [class.border-transparent]="activeImage() !== img">
                    <img [src]="img" [alt]="'Hình ' + (i + 1)" class="w-full h-full object-cover" />
                  </button>
                }
              </div>
            }
          </div>

          <!-- Product Info -->
          <div>
            <h1 class="text-3xl font-bold text-gray-900 mb-2">
              {{ getProductName(product()!) }}
            </h1>

            @if (product()!.merchant) {
              <div class="flex items-center gap-2 mb-4">
                <span class="text-gray-500 text-sm">{{ product()!.merchant!.name }}</span>
                @if (product()!.merchant!.averageRating) {
                  <span class="flex items-center gap-1 text-sm text-gray-600">
                    ★ {{ product()!.merchant!.averageRating.toFixed(1) }}
                  </span>
                }
                @if (product()!.merchant!.city) {
                  <span class="text-gray-400 text-sm">• {{ product()!.merchant!.city }}</span>
                }
              </div>
            }

            <!-- Price -->
            <div class="mb-6">
              <p class="text-4xl font-bold text-orange-600">
                {{ formatPrice(product()!.price) }}
              </p>
              @if (product()!.stock <= 0) {
                <p class="text-red-500 text-sm mt-1 font-medium">Hết hàng</p>
              } @else if (product()!.stock <= 5) {
                <p class="text-orange-500 text-sm mt-1">Chỉ còn {{ product()!.stock }} sản phẩm</p>
              } @else {
                <p class="text-green-600 text-sm mt-1">Còn hàng</p>
              }
            </div>

            <!-- Description -->
            @if (getDescription(product()!)) {
              <div class="mb-6">
                <h3 class="font-semibold text-gray-900 mb-2">Mô tả</h3>
                <p class="text-gray-600 leading-relaxed whitespace-pre-line">
                  {{ getDescription(product()!) }}
                </p>
              </div>
            }

            <!-- Stock Info -->
            <div class="flex items-center gap-4 mb-6">
              <span class="text-gray-600 text-sm">Số lượng:</span>
              <div class="flex items-center border border-gray-300 rounded-lg">
                <button
                  (click)="decreaseQty()"
                  [disabled]="quantity() <= 1"
                  class="px-3 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50 transition">
                  −
                </button>
                <input
                  type="number"
                  [value]="quantity()"
                  (change)="onQuantityChange($event)"
                  min="1"
                  [max]="product()!.stock"
                  class="w-16 text-center border-x border-gray-300 py-2 outline-none" />
                <button
                  (click)="increaseQty()"
                  [disabled]="quantity() >= product()!.stock"
                  class="px-3 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50 transition">
                  +
                </button>
              </div>
              <span class="text-gray-500 text-sm">
                (Còn {{ product()!.stock }} sản phẩm)
              </span>
            </div>

            <!-- Add to Cart -->
            <div class="flex gap-4">
              <button
                (click)="addToCart()"
                [disabled]="product()!.stock <= 0 || addingToCart()"
                class="flex-1 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2">
                @if (addingToCart()) {
                  <span class="animate-spin">⟳</span> Đang thêm...
                } @else {
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
                          d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  Thêm vào giỏ hàng
                }
              </button>
            </div>

            @if (addedToCart()) {
              <p class="text-green-600 text-sm mt-3 font-medium">
                ✓ Đã thêm vào giỏ hàng!
              </p>
            }

            <!-- Product Meta -->
            @if (product()!.sku) {
              <p class="text-gray-400 text-sm mt-4">SKU: {{ product()!.sku }}</p>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [],
})
export class ProductDetailComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly route = inject(ActivatedRoute);

  readonly product = signal<Product | null>(null);
  readonly loading = signal(true);
  readonly quantity = signal(1);
  readonly addingToCart = signal(false);
  readonly addedToCart = signal(false);
  readonly activeImage = signal<string | null>(null);

  ngOnInit(): void {
    this.route.params.subscribe((params) => {
      const id = params['id'];
      if (id) {
        this.loadProduct(id);
      }
    });
  }

  loadProduct(id: string): void {
    this.loading.set(true);
    this.productService.findById(id).subscribe({
      next: (p) => {
        this.product.set(p);
        const images = this.allImages();
        this.activeImage.set(images.length > 0 ? images[0] : null);
        this.loading.set(false);
      },
      error: () => {
        this.product.set(null);
        this.loading.set(false);
      },
    });
  }

  get allImages(): () => string[] {
    return () => {
      const p = this.product();
      if (!p?.metadata) return [];
      const imgs = p.metadata.images as string[] | undefined;
      if (imgs?.length) return imgs;
      if (p.metadata.thumbnail) return [p.metadata.thumbnail as string];
      return [];
    };
  }

  setActiveImage(img: string): void {
    this.activeImage.set(img);
  }

  increaseQty(): void {
    const p = this.product();
    if (p && this.quantity() < p.stock) {
      this.quantity.update((q) => q + 1);
    }
  }

  decreaseQty(): void {
    if (this.quantity() > 1) {
      this.quantity.update((q) => q - 1);
    }
  }

  onQuantityChange(event: Event): void {
    const val = parseInt((event.target as HTMLInputElement).value, 10);
    const p = this.product();
    if (!isNaN(val) && p) {
      this.quantity.set(Math.max(1, Math.min(val, p.stock)));
    }
  }

  addToCart(): void {
    const p = this.product();
    if (!p || p.stock <= 0) return;

    this.addingToCart.set(true);
    setTimeout(() => {
      this.cartService.addToCart(p, this.quantity());
      this.addingToCart.set(false);
      this.addedToCart.set(true);
      setTimeout(() => this.addedToCart.set(false), 3000);
    }, 300);
  }

  getProductName(p: Product): string {
    if (typeof p.name === 'string') return p.name;
    return (p.name as any)?.vi || (p.name as any)?.en || 'Sản phẩm';
  }

  getDescription(p: Product): string {
    if (!p.description) return '';
    if (typeof p.description === 'string') return p.description;
    return (p.description as any)?.vi || (p.description as any)?.en || '';
  }

  formatPrice(price: number | string): string {
    const val = typeof price === 'string' ? parseFloat(price) : price;
    return `${val.toLocaleString('vi-VN')} ₫`;
  }
}
