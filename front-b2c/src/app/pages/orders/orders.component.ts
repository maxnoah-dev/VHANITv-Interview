import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { HttpClient, HttpParams } from '@angular/common/http';
import { DatePipe, CurrencyPipe } from '@angular/common';

interface OrderItem {
  productExternalId: string;
  productName: string;
  quantity: number;
  priceAtOrder: number;
  subtotal: number;
}

interface Order {
  externalId: string;
  status: string;
  totalAmount: number;
  merchant?: { externalId: string; name: string };
  itemCount: number;
  items: OrderItem[];
  createdAt: string;
}

@Component({
  imports: [RouterModule, DatePipe, CurrencyPipe],
  selector: 'app-orders',
  template: `
    <div class="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 class="text-3xl font-bold text-gray-900 mb-8">Đơn hàng của tôi</h1>

      @if (loading()) {
        <div class="space-y-4">
          @for (i of [1,2,3]; track i) {
            <div class="bg-white rounded-xl border border-gray-200 p-6 animate-pulse">
              <div class="h-4 bg-gray-200 rounded w-1/4 mb-4"></div>
              <div class="h-3 bg-gray-200 rounded w-1/2"></div>
            </div>
          }
        </div>
      } @else if (orders().length === 0) {
        <div class="text-center py-20 bg-white rounded-xl border border-gray-200">
          <svg class="w-20 h-20 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <h3 class="text-lg font-semibold text-gray-700 mb-2">Chưa có đơn hàng</h3>
          <p class="text-gray-500 mb-6">Bắt đầu mua sắm ngay</p>
          <a routerLink="/products"
             class="inline-block bg-orange-500 hover:bg-orange-600 text-white font-semibold py-2 px-6 rounded-lg transition">
            Khám phá sản phẩm
          </a>
        </div>
      } @else {
        <div class="space-y-4">
          @for (order of orders(); track order.externalId) {
            <div class="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <!-- Order Header -->
              <div class="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50">
                <div class="flex items-center gap-4">
                  <span class="text-sm text-gray-500">
                    {{ order.createdAt | date:'dd/MM/yyyy HH:mm' }}
                  </span>
                  <span class="text-sm text-gray-400">•</span>
                  <span class="text-sm text-gray-600">
                    {{ order.merchant?.name || 'Cửa hàng' }}
                  </span>
                </div>
                <span class="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold"
                      [class]="getStatusClass(order.status)">
                  {{ getStatusLabel(order.status) }}
                </span>
              </div>

              <!-- Order Items -->
              <div class="p-6 space-y-3">
                @for (item of order.items; track item.productExternalId) {
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-3">
                      <span class="text-gray-500 text-sm">{{ item.quantity }}×</span>
                      <a [routerLink]="['/products', item.productExternalId]"
                         class="font-medium text-gray-900 hover:text-orange-500 transition">
                        {{ item.productName }}
                      </a>
                    </div>
                    <span class="text-gray-700 font-medium">
                      {{ item.subtotal | number:'1.0-0' }} ₫
                    </span>
                  </div>
                }
              </div>

              <!-- Order Footer -->
              <div class="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                <span class="text-gray-600 text-sm">Mã đơn: {{ order.externalId.slice(0, 8) }}...</span>
                <span class="text-xl font-bold text-orange-600">
                  {{ order.totalAmount | number:'1.0-0' }} ₫
                </span>
              </div>
            </div>
          }
        </div>

        <!-- Pagination -->
        @if (totalPages() > 1) {
          <div class="flex justify-center mt-8 gap-2">
            <button
              (click)="goToPage(currentPage() - 1)"
              [disabled]="currentPage() <= 1"
              class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition">
              ←
            </button>
            @for (page of visiblePages(); track page) {
              <button
                (click)="goToPage(page)"
                class="px-4 py-2 rounded-lg text-sm font-medium"
                [class.bg-orange-500]="currentPage() === page"
                [class.text-white]="currentPage() === page"
                [class.border]="currentPage() !== page"
                [class.border-gray-300]="currentPage() !== page"
                [class.text-gray-700]="currentPage() !== page"
                [class.hover-bg-gray-50]="currentPage() !== page">
                {{ page }}
              </button>
            }
            <button
              (click)="goToPage(currentPage() + 1)"
              [disabled]="currentPage() >= totalPages()"
              class="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition">
              →
            </button>
          </div>
        }
      }
    </div>
  `,
  styles: [],
})
export class OrdersComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/orders';

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(true);
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.loading.set(true);
    const params = new HttpParams()
      .set('page', this.currentPage().toString())
      .set('limit', '10');

    this.http.get<any>(this.baseUrl, { params }).subscribe({
      next: (res) => {
        this.orders.set(res.data || []);
        this.totalPages.set(res.meta?.lastPage || 1);
        this.loading.set(false);
      },
      error: () => {
        this.orders.set([]);
        this.loading.set(false);
      },
    });
  }

  goToPage(page: number): void {
    if (page < 1 || page > this.totalPages()) return;
    this.currentPage.set(page);
    this.loadOrders();
  }

  get visiblePages(): () => number[] {
    return () => {
      const total = this.totalPages();
      const current = this.currentPage();
      const pages: number[] = [];
      const start = Math.max(1, current - 2);
      const end = Math.min(total, current + 2);
      for (let i = start; i <= end; i++) pages.push(i);
      return pages;
    };
  }

  getStatusClass(status: string): string {
    const map: Record<string, string> = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-blue-100 text-blue-800',
      preparing: 'bg-orange-100 text-orange-800',
      delivering: 'bg-purple-100 text-purple-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return map[status?.toLowerCase()] || 'bg-gray-100 text-gray-800';
  }

  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      pending: 'Chờ xác nhận',
      confirmed: 'Đã xác nhận',
      preparing: 'Đang chuẩn bị',
      delivering: 'Đang giao',
      completed: 'Hoàn thành',
      cancelled: 'Đã hủy',
    };
    return labels[status?.toLowerCase()] || status;
  }
}
