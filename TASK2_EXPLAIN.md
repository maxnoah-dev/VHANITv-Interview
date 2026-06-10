# TASK 2 - Implement Courier Registration Flow

## Phần 1 – What You Have Done (Cách làm)

### Implementation Details

Xây dựng module Courier (tài xế giao hàng) hoàn chỉnh từ đầu. Bao gồm database design, backend API, và frontend management.

**Database (Part A):**
- So sánh Courier với Agency/Merchant model
- Bổ sung các trường cần thiết: externalId, fullName, approvalStatus, rejectionReason, approvedAt, approvedBy, rejectedAt, rejectedBy, isOnline, licensePlate, city, district
- Tạo CourierOtp model riêng cho OTP registration flow
- Thêm unique constraints cho phone, email
- Thêm indexes cho performance
- Implement soft delete với deletedAt
- Update seed.ts với permissions: courier:create, courier:read, courier:update, courier:delete, courier:approve, courier:reject

**Backend (Part B):**
- Tạo Courier module với cấu trúc 6 files: module, controller, service, dto, entity, guards
- Implement CourierQueryBuilder cho dynamic queries
- OTP registration flow: requestOtp -> verifyOtpAndRegister
- CRUD APIs cho courier management
- Admin approval/rejection endpoints
- RBAC với CourierOwnershipGuard và RolesGuard
- Unit tests cho approval flow

**Frontend (Part C):**
- Pending Approvals page trong front-management
- Approve action trực tiếp từ danh sách
- Reject modal với reason input
- Signals-based state management
- Responsive design cho mobile

### Pattern Adherence

Tuân thủ kiến trúc có sẵn trong project:
- **Backend:** NestJS module structure (Module, Controller, Service, DTO, Entity, QueryBuilder, Guards)
- **Frontend:** Angular standalone components với signals
- **Database:** Prisma ORM với migrations

**File structure:**
```
courier/
  courier.module.ts
  courier.controller.ts
  courier.service.ts
  dto/courier.dto.ts
  entities/courier.entity.ts
  guards/courier-ownership.guard.ts
  builders/courier-query.builder.ts
  __tests__/courier.service.spec.ts
```

### Testing & Verification

**Unit Tests đã viết:**
- approve() - Happy path: Courier APPROVED, role created
- approve() - Already APPROVED: Idempotent, không lỗi
- approve() - Already REJECTED: BadRequestException
- approve() - Courier not found: NotFoundException
- reject() - Happy path: Courier REJECTED, reason set
- reject() - No reason: BadRequestException
- reject() - Already APPROVED: BadRequestException
- findAll() - Pagination: Correct skip/limit
- findAll() - Status filter: Only matching status

**Manual testing:**
- Test OTP flow: request -> verify -> register
- Test approval flow với admin account
- Test rejection flow với reason validation
- Test permission denied cases

---

## Phần 2 – Technical Justification (Tại sao)

### Decision Making

**Tại sao tách CourierOtp riêng với OtpVerification?**

Courier OTP có lifecycle khác với OTP đăng nhập thông thường:
- Scope khác nhau (courier registration vs user login)
- Không conflict khi courier đăng ký cùng lúc user đăng nhập
- Dễ quản lý và maintain riêng

**Tại sao dùng UUID làm externalId?**

Internal ID (auto-increment) không được expose ra API. UUID làm public identifier để tránh IDOR attacks. User không thể đoán được các IDs khác trong hệ thống.

**Tại sao dùng CourierOwnershipGuard thay vì chỉ RolesGuard?**

- RolesGuard: Check role name (PLATFORM_ADMIN, COURIER)
- CourierOwnershipGuard: Check courier resource ownership (tài xế chỉ được sửa profile của chính mình)

### Security & Stability

**OTP Security:**
- OTP hashed với bcrypt, không lưu plain text
- Rate limiting: max 5 requests/15 phút
- Attempts limit: max 10 lần verify
- Expiration: 5 phút

**Race Condition Prevention:**
- Dùng Prisma transaction cho approval/rejection flow
- Idempotent: gọi approve 2 lần không lỗi

**Data Integrity:**
- Soft delete với deletedAt timestamp
- Unique constraints trên phone, email, externalId
- Indexes cho query performance

### Engineering Trade-offs

**Những gì đã làm:**
- Full Courier module từ database đến API đến frontend
- OTP flow với hashing, rate limiting, expiration
- Approval/rejection workflow với transaction
- Unit tests cho approval flow
- Soft delete, UUID external ID

**Những gì chưa làm (do giới hạn thời gian):**
- Audit logging cho admin actions: có thể implement bằng cách tạo ApprovalAuditLog entity
- Idempotent endpoints: đã implement cơ bản nhưng có thể improve với SELECT ... FOR UPDATE
- Email/SMS notification: cần thêm notification service integration
