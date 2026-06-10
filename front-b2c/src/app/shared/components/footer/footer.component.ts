import { Component } from '@angular/core';
import { RouterModule } from '@angular/router';

@Component({
  imports: [RouterModule],
  selector: 'app-footer',
  template: `
    <footer class="bg-gray-900 text-gray-300">
      <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
          <!-- Brand -->
          <div class="col-span-1 md:col-span-2">
            <div class="flex items-center gap-2 mb-4">
              <div class="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center">
                <span class="text-white font-bold text-lg">V</span>
              </div>
              <span class="font-bold text-xl text-white">VHandelivery</span>
            </div>
            <p class="text-sm text-gray-400 max-w-sm">
              Nền tảng giao hàng nhanh chóng, đáng tin cậy. Kết nối người mua, cửa hàng và tài xế trong một hệ sinh thái duy nhất.
            </p>
          </div>

          <!-- Quick Links -->
          <div>
            <h3 class="text-white font-semibold mb-4">Liên kết nhanh</h3>
            <ul class="space-y-2 text-sm">
              <li><a routerLink="/" class="hover:text-orange-400 transition">Trang chủ</a></li>
              <li><a routerLink="/products" class="hover:text-orange-400 transition">Sản phẩm</a></li>
              <li><a routerLink="/cart" class="hover:text-orange-400 transition">Giỏ hàng</a></li>
              <li><a routerLink="/orders" class="hover:text-orange-400 transition">Đơn hàng của tôi</a></li>
            </ul>
          </div>

          <!-- Support -->
          <div>
            <h3 class="text-white font-semibold mb-4">Hỗ trợ</h3>
            <ul class="space-y-2 text-sm">
              <li><a href="#" class="hover:text-orange-400 transition">Trung tâm trợ giúp</a></li>
              <li><a href="#" class="hover:text-orange-400 transition">Chính sách giao hàng</a></li>
              <li><a href="#" class="hover:text-orange-400 transition">Chính sách đổi trả</a></li>
              <li><a href="#" class="hover:text-orange-400 transition">Liên hệ</a></li>
            </ul>
          </div>
        </div>

        <div class="border-t border-gray-800 mt-8 pt-8 text-center text-sm text-gray-500">
          <p>&copy; {{ currentYear }} VHandelivery. Tất cả quyền được bảo lưu.</p>
        </div>
      </div>
    </footer>
  `,
  styles: [],
})
export class FooterComponent {
  readonly currentYear = new Date().getFullYear();
}
