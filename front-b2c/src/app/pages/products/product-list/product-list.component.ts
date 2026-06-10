import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ProductService } from '../../../shared/services/product.service';
import { Product, ProductListResponse } from '../../../shared/interfaces/product.interface';

@Component({
  imports: [RouterModule],
  selector: 'app-product-list',
  template: `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <!-- Page Header -->
      <div class="mb-8">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">
          @if (currentSearch()) {
            Kết quả tìm kiếm "{{ currentSearch() }}"
          } @else if (currentCategory()) {
            {{ currentCategory() }}
          } @else {
            Tất cả sản phẩm
          }
        </h1>
        <p class="text-gray-500">
          @if (!loading()) {
            {{ total() }} sản phẩm
          } @else {
            Đang tải...
          }
        </p>
      </div>

      <!-- Filters & Sort -->
      <div class="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <!-- Search Input -->
        <div class="relative w-full sm:w-80">
          <input
            type="text"
            [value]="searchInput()"
            (input)="onSearchInput($event)"
            (keyup.enter)="onSearch()"
            placeholder="Tìm kiếm sản phẩm..."
            class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none"
          />
          <svg class="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
        </div>

        <!-- Category Pills -->
        <div class="flex flex-wrap gap-2">
          <button
            (click)="clearCategory()"
            class="px-4 py-1.5 rounded-full text-sm font-medium transition"
            [class.bg-orange-500]="!currentCategory()"
            [class.text-white]="!currentCategory()"
            [class.bg-gray-100]="!!currentCategory()"
            [class.text-gray-700]="!!currentCategory()"
          >
            Tất cả
          </button>
          @for (cat of categories; track cat.code) {
            <button
              (click)="setCategory(cat.code)"
              class="px-4 py-1.5 rounded-full text-sm font-medium transition"
              [class.bg-orange-500]="currentCategory() === cat.code"
              [class.text-white]="currentCategory() === cat.code"
              [class.bg-gray-100]="currentCategory() !== cat.code"
              [class.text-gray-700]="currentCategory() !== cat.code"
            >
              {{ cat.name }}
            </button>
          }
        </div>
      </div>

      <!-- Product Grid -->
      @if (loading()) {
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          @for (i of skeletonArray; track i) {
            <div class="bg-white rounded-xl shadow-sm overflow-hidden animate-pulse">
              <div class="aspect-square bg-gray-200"></div>
              <div class="p-4 space-y-3">
                <div class="h-4 bg-gray-200 rounded w-3/4"></div>
                <div class="h-4 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          }
        </div>
      } @else if (products().length === 0) {
        <div class="text-center py-20">
          <svg class="w-20 h-20 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
          </svg>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">Không tìm thấy sản phẩm</h3>
          <p class="text-gray-500">Thử tìm kiếm với từ khóa khác</p>
        </div>
      } @else {
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          @for (product of products(); track product.externalId) {
            <a [routerLink]="['/products', product.externalId]"
               class="group bg-white rounded-xl shadow-sm overflow-hidden hover:shadow-md transition border border-gray-100">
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
              <div class="p-4">
                <h3 class="font-semibold text-gray-900 line-clamp-2 mb-1 group-hover:text-orange-500 transition">
                  {{ getProductName(product) }}
                </h3>
                @if (product.merchant) {
                  <p class="text-xs text-gray-500 mb-2">{{ product.merchant.name }}</p>
                }
                <div class="flex items-center justify-between">
                  <p class="text-lg font-bold text-orange-600">
                    {{ formatPrice(product.price) }}
                  </p>
                  @if (product.merchant?.averageRating) {
                    <span class="text-xs text-gray-500 flex items-center gap-1">
                      ★ {{ (product.merchant?.averageRating || 0).toFixed(1) }}
                    </span>
                  }
                </div>
              </div>
            </a>
          }
        </div>

        <!-- Pagination -->
        @if (totalPages() > 1) {
          <div class="flex justify-center mt-8 gap-2">
            <button
              (click)="goToPage(currentPage() - 1)"
              [disabled]="currentPage() <= 1"
              class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition">
              ←
            </button>
            @for (page of visiblePages(); track page) {
              <button
                (click)="goToPage(page)"
                class="px-4 py-2 rounded-lg text-sm font-medium transition"
                [class.bg-orange-500]="currentPage() === page"
                [class.text-white]="currentPage() === page"
                [class.border]="currentPage() !== page"
                [class.border-gray-300]="currentPage() !== page"
                [class.text-gray-700]="currentPage() !== page"
                [class.hover-bg-gray-50]="currentPage() !== page"
              >
                {{ page }}
              </button>
            }
            <button
              (click)="goToPage(currentPage() + 1)"
              [disabled]="currentPage() >= totalPages()"
              class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition">
              →
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [],
})
export class ProductListComponent implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly route = inject(ActivatedRoute);

  readonly products = signal<Product[]>([]);
  readonly loading = signal(true);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly total = signal(0);
  readonly currentSearch = signal('');
  readonly currentCategory = signal('');
  readonly searchInput = signal('');

  readonly categories = [
    { name: 'Thực phẩm', code: 'food' },
    { name: 'Đồ uống', code: 'drinks' },
    { name: 'Bánh kẹo', code: 'snacks' },
    { name: 'Hàng tạp hóa', code: 'grocery' },
  ];

  readonly skeletonArray = Array(8).fill(0).map((_, i) => i);

  readonly visiblePages = computed(() => {
    const total = this.totalPages();
    const current = this.currentPage();
    const pages: number[] = [];
    const start = Math.max(1, current - 2);
    const end = Math.min(total, current + 2);
    for (let i = start; i <= end; i++) pages.push(i);
    return pages;
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const search = params['search'] || '';
      const category = params['category'] || '';
      this.searchInput.set(search);
      this.currentSearch.set(search);
      this.currentCategory.set(category);
      this.currentPage.set(1);
      this.loadProducts();
    });
  }

  loadProducts(): void {
    this.loading.set(true);
    this.productService.findAllPublic({
      page: this.currentPage(),
      limit: 12,
      search: this.currentSearch(),
      category: this.currentCategory(),
    }).subscribe({
      next: (res) => {
        this.products.set(res.data);
        this.total.set(res.meta.total);
        this.totalPages.set(res.meta.lastPage);
        this.loading.set(false);
      },
      error: () => this.loading.set(false),
    });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  onSearchInput(event: Event): void {
    this.searchInput.set((event.target as HTMLInputElement).value);
  }

  onSearch(): void {
    const q = this.searchInput().trim();
    this.currentSearch.set(q);
    this.currentPage.set(1);
    this.loadProducts();
  }

  setCategory(code: string): void {
    this.currentCategory.set(code);
    this.currentPage.set(1);
    this.loadProducts();
  }

  clearCategory(): void {
    this.currentCategory.set('');
    this.currentPage.set(1);
    this.loadProducts();
  }

  getProductName(product: Product): string {
    if (typeof product.name === 'string') return product.name;
    return (product.name as any)?.vi || (product.name as any)?.en || 'Sản phẩm';
  }

  getProductImage(product: Product): string | null {
    const meta = product.metadata;
    if (meta?.thumbnail) return meta.thumbnail as string;
    if (meta?.images?.length) return meta.images[0];
    return null;
  }

  formatPrice(price: number | string): string {
    const val = typeof price === 'string' ? parseFloat(price) : price;
    return `${val.toLocaleString('vi-VN')} ₫`;
  }
}
