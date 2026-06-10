# TASK 3 - Merchant Product Flow & B2C Display

## Phần 1 – What You Have Done (Cách làm)

### Implementation Details

Thiết kế và implement luồng quản lý sản phẩm và đặt hàng đầy đủ. Merchant Owner quản lý sản phẩm qua Front Management, còn khách hàng xem và đặt hàng qua B2C storefront.

**Backend (Part A):**
- Merchant APPROVED check trước khi tạo sản phẩm
- Role validation: chỉ MERCHANT_OWNER được tạo sản phẩm
- Ownership check: chỉ được tạo sản phẩm cho merchant của mình
- Product listing pagination với skip/take
- Courier eligibility check (chỉ APPROVED + ONLINE)
- Order Module với Prisma transaction cho atomicity
- Stock validation trước khi tạo order

**Frontend Merchant Management (Part B):**
- Product Management page trong front-management
- Create/Update/Delete product operations
- Product form với validation
- Routes configuration trong app.routes.ts

**Frontend B2C Storefront (Part C):**
- Xây từ đầu front-b2c với Angular 20
- Product listing page với search, filter, pagination
- Product detail page với image gallery
- Cart service với signals-based state
- Order creation flow
- Orders history page
- Lazy-loaded routes
- SEO optimization (meta tags, Vietnamese lang)

### Pattern Adherence

Tuân thủ kiến trúc có sẵn trong project:
- **Backend:** NestJS module structure, Prisma ORM
- **Frontend B2C:** Angular 20 standalone components, signals, Tailwind CSS
- **Database:** Product model với name localized JSON, price Decimal, stock, sku, isActive, metadata JSON

### Testing & Verification

**Manual testing:**
- Test tạo product với merchant chưa APPROVED -> phải bị reject
- Test tạo product với non-merchant user -> phải bị reject
- Test pagination: skip/take hoạt động đúng
- Test cart: add, update quantity, remove items
- Test order creation: stock decrement đúng

---

## Phần 2 – Technical Justification (Tại sao)

### Decision Making

**Tại sao dùng Angular signals cho cart state?**

Angular signals là native reactivity system trong Angular 20:
- Reactive, tree-shakeable
- Không cần external state library như NgRx
- Computed signals cho derived state (itemCount, totalAmount)
- localStorage persistence đơn giản

**Tại sao tách Order Module riêng?**

Order creation là business logic phức tạp:
- Cần validate stock trước khi tạo
- Cần decrement stock và create order atomic
- Tách riêng dễ maintain và test

**Tại sao courierId nullable trong Order?**

Khi tạo order, courier chưa được assign ngay:
- Order bắt đầu ở status PENDING
- Courier sẽ được assign bởi hệ thống hoặc admin sau
- Business logic check eligibility (APPROVED + ONLINE) sẽ implement trong Courier assignment flow riêng

### Security & Stability

**Merchant APPROVED Check:**
- Trong ProductService.create(), kiểm tra `merchant.approvalStatus !== 'APPROVED'` trước khi cho phép tạo sản phẩm
- Dùng ForbiddenException để reject unauthenticated requests
- Defense-in-depth: guard ở controller, business rule ở service

**Role & Ownership Validation:**
- Kiểm tra userId có vai trò MERCHANT_OWNER
- Kiểm tra product thuộc merchant của user
- Platform admin được phép thao tác mọi product

**Order Atomicity:**
- Dùng Prisma $transaction cho stock decrement + order creation
- Nếu một trong hai fail, cả hai đều rollback

### Engineering Trade-offs

**Những gì đã làm:**
- Full product flow từ backend đến frontend B2C
- Order module với transaction
- Signals-based cart state
- Pagination và filtering
- SEO optimization
- Lazy loading routes

**Những gì chưa làm (do giới hạn thời gian):**
- Nearest courier selection: cần geo-indexing (PostGIS) hoặc Haversine formula
- Full-text search: dùng PostgreSQL ILIKE hoặc tsvector
- Redis caching: cần infrastructure Redis
- Multiple image upload: hiện tại chỉ support single image
- Publish/Unpublish toggle: cần thêm ProductStatus enum (DRAFT/PUBLISHED/ARCHIVED)
