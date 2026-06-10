import { Component, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { CartService } from '../../services/cart.service';

@Component({
  imports: [RouterModule],
  selector: 'app-header',
  template: `
    <header class="bg-white shadow-sm sticky top-0 z-50">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex items-center justify-between h-16">
          <!-- Logo -->
          <a routerLink="/" class="flex items-center gap-2">
            <div class="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
              <span class="text-white font-bold text-lg">V</span>
            </div>
            <span class="font-bold text-xl text-gray-900">VHandelivery</span>
          </a>

          <!-- Search Bar -->
          <div class="hidden md:flex flex-1 max-w-lg mx-8">
            <div class="relative w-full">
              <input
                type="text"
                [value]="searchQuery()"
                (input)="onSearchInput($event)"
                (keyup.enter)="onSearch()"
                placeholder="Tìm kiếm sản phẩm..."
                class="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-orange-500 outline-none transition"
              />
              <svg class="absolute left-3 top-2.5 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
          </div>

          <!-- Navigation -->
          <nav class="flex items-center gap-4">
            <a routerLink="/" class="text-gray-700 hover:text-orange-500 transition font-medium">
              Trang chủ
            </a>
            <a routerLink="/products" class="text-gray-700 hover:text-orange-500 transition font-medium">
              Sản phẩm
            </a>

            <!-- Cart -->
            <a routerLink="/cart" class="relative p-2 text-gray-700 hover:text-orange-500 transition">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
              @if (cartService.itemCount() > 0) {
                <span class="absolute -top-1 -right-1 bg-orange-500 text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                  {{ cartService.itemCount() }}
                </span>
              }
            </a>

            <!-- Auth Links -->
            <a routerLink="/login" class="text-gray-700 hover:text-orange-500 transition font-medium">
              Đăng nhập
            </a>
          </nav>
        </div>
      </div>
    </header>
  `,
  styles: [],
})
export class HeaderComponent {
  protected readonly cartService = inject(CartService);
  protected readonly searchQuery = signal('');

  onSearchInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.searchQuery.set(value);
  }

  onSearch(): void {
    const q = this.searchQuery().trim();
    if (q) {
      window.location.href = `/products?search=${encodeURIComponent(q)}`;
    }
  }
}
