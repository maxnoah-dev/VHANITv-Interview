# TASK 1 – Code Review & Critical Issue Analysis

---

## Tổng quan

Sau khi đọc kỹ toàn bộ codebase VHANIT Delivery, mình tìm được **8 vấn đề** thực sự, tập trung chủ yếu ở phần OTP flow và authentication. Nói chung thì codebase tổng quan khá ổn, nhưng OTP flow có nhiều lỗ hổng bảo mật nghiêm trọng.

---

## ISSUE #1 – Log OTP ra console (Critical)

**File:** `api-service/src/app/otp/otp.service.ts` – dòng 20
**Severity:** CRITICAL

```typescript
console.log(`[OTP-DEBUG] OTP for ${dto.phone}: ${code}`);
```

**Vấn đề:**
OTP 6 số được in ra console ngay trong code. Bất kỳ ai đọc được server logs đều thấy OTP và có thể verify thay user.

**Hậu quả:**
- Attacker đọc được OTP từ logs → chiếm tài khoản người dùng
- Nếu logs leak lên CloudWatch, Datadog → toàn bộ hệ thống OTP bị bypass
- Vi phạm OWASP A01:2021

**Cách fix:**

```typescript
// Xóa dòng log OTP hoàn toàn, hoặc nếu muốn giữ debug thì:
if (process.env.NODE_ENV !== 'production') {
  this.logger.debug(`OTP generated for ${dto.phone}`);
}
// KHÔNG BAO GIỜ log OTP thực
```

**Trade-off:** None – chỉ cần xóa dòng log.

---

## ISSUE #2 – Không có rate limit trên OTP request (Critical)

**File:** `api-service/src/app/otp/otp.service.ts` – dòng 14–30
**Severity:** CRITICAL

```typescript
async requestOtp(dto: RequestOtpDto) {
  // Không có giới hạn gì ở đây
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  // ...
}
```

**Vấn đề:**
Endpoint `POST /api/merchants/otp/request` không có rate limit. Attacker gọi được bao nhiêu request tùy ý.

**Hậu quả:**
- SMS bombing: gửi hàng nghìn OTP đến số điện thoại nạn nhân
- Gây quá tải SMS gateway → tốn tiền công ty
- Mở đường cho brute force attack

**Cách fix:**

```typescript
private async checkRateLimit(phone: string): Promise<void> {
  const key = `otp:${phone}`;
  const attempts = await this.cacheService.get<number>(key) ?? 0;

  if (attempts >= 5) {
    throw new TooManyRequestsException(
      'Too many OTP requests. Please try again after 15 minutes.'
    );
  }

  await this.cacheService.set(key, attempts + 1, 15 * 60);
}
```

**Trade-off:** Low – cần thêm Redis hoặc in-memory cache.

---

## ISSUE #3 – OTP verify không giới hạn số lần thử (Critical)

**File:** `api-service/src/app/otp/otp.service.ts` – dòng 33–61
**Severity:** CRITICAL

```typescript
async verifyOtp(dto: VerifyOtpDto, type: string) {
  const record = await this.prisma.otpVerification.findFirst({ ... });

  if (!record || record.verified) {
    throw new BadRequestException(AUTH_MESSAGES.INVALID_OR_EXPIRED_OTP);
  }
  // Không kiểm tra đã thử bao nhiêu lần
  // Không có lockout sau nhiều lần sai
}
```

**Vấn đề:**
Không có attempt counter. Attacker thử 1 triệu combinations OTP (6 số) mà không bị khóa.

**Hậu quả:**
- Brute force OTP → account takeover
- Với 100 requests/giây → ~2.7 giờ để brute force thành công

**Cách fix:**

```typescript
// Thêm tracking failed attempts
if (!record) {
  await this.incrementFailedAttempts(dto.phone);
  throw new BadRequestException(AUTH_MESSAGES.INVALID_OR_EXPIRED_OTP);
}
```

**Trade-off:** Low.

---

## ISSUE #4 – OTP endpoints không có guard (Critical)

**File:** `api-service/src/app/merchant/merchant.controller.ts` – dòng 26–34
**Severity:** CRITICAL

```typescript
@Post('otp/request')
requestOtp(@Body() dto: RequestOtpDto) {  // ← Không có guard
  return this.merchantService.requestOtp(dto);
}

@Post('otp/verify')
verifyOtp(@Body() dto: VerifyOtpDto) {   // ← Không có guard
  return this.merchantService.verifyOtp(dto);
}
```

**Vấn đề:**
OTP endpoints không có `@UseGuards(JwtAuthGuard)`. Ai cũng gọi được, không cần đăng nhập.

**Hậu quả:**
- Kết hợp với Issue #2, #3 → attacker spam OTP và brute force thoải mái mà không cần token

**Cách fix:**

```typescript
@UseGuards(JwtAuthGuard)  // Thêm guard
@Post('otp/request')
requestOtp(@Body() dto: RequestOtpDto) { ... }
```

**Trade-off:** Low.

---

## ISSUE #5 – Race condition khi verify OTP (Major)

**File:** `api-service/src/app/otp/otp.service.ts` – dòng 33–61
**Severity:** MAJOR

**Vấn đề:**
Verify OTP gồm 2 bước không atomic:
1. Tìm record (findFirst)
2. Update `verified = true`

Không có transaction → 2 request cùng lúc có thể dùng chung 1 OTP để verify.

**Hậu quả:**
- Cùng 1 OTP nhận được 2 verification tokens khác nhau
- Có thể tạo 2 merchant accounts từ 1 OTP

**Cách fix:**

```typescript
await this.prisma.$transaction(async (tx) => {
  const record = await tx.otpVerification.findFirst({
    where: { phone: dto.phone, code: dto.code, verified: false, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: 'desc' },
  });

  if (!record) throw new BadRequestException(AUTH_MESSAGES.INVALID_OR_EXPIRED_OTP);

  await tx.otpVerification.update({
    where: { id: record.id },
    data: { verified: true },
  });

  const payload = { phone: dto.phone, type };
  const token = this.jwtService.sign(payload, { expiresIn: '15m' });
  return token;
});
```

**Trade-off:** Low.

---

## ISSUE #6 – Mass assignment trong DTO (Major)

**File:** `api-service/src/app/merchant/dto/create-merchant.dto.ts`
**Severity:** MAJOR

**Vấn đề:**
DTO dùng `@nestjs/mapped-types` (PartialType), kế thừa toàn bộ fields từ base class. Attacker gửi thêm fields không mong muốn.

**Hậu quả:**
- Inject `approvalStatus: 'APPROVED'` → tự approve merchant mà không cần admin
- Set `ownerId` → chiếm merchant của người khác
- Privilege escalation

**Cách fix:**

```typescript
// Viết DTO riêng, không dùng mapped-types
export class CreateMerchantDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsOptional()
  address?: string;

  // Chỉ define những fields client ĐƯỢC PHÉP gửi
  // KHÔNG BAO GỒM: approvalStatus, ownerId, externalId
}
```

**Trade-off:** Zero.

---

## ISSUE #7 – Không có global rate limiter (Major)

**File:** `api-service/src/main.ts`
**Severity:** MAJOR

**Vấn đề:**
Không có `@nestjs/throttler` hoặc bất kỳ rate limiting global nào. Toàn bộ API không được bảo vệ.

**Hậu quả:**
- Brute force password trên login
- Brute force OTP
- API abuse / DoS

**Cách fix:**

```typescript
// app.module.ts
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      name: 'default',
      ttl: 60000,
      limit: 100,
    }]),
  ],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
```

**Trade-off:** Low.

---

## ISSUE #8 – Error messages leak thông tin (Minor→Major)

**File:** `api-service/src/app/common/filters/http-exception.filter.ts` – dòng 28–40
**Severity:** MINOR → MAJOR

**Vấn đề:**
Khi xảy ra Prisma `P2002` (unique constraint), response trả về error message gốc của Prisma. Attacker biết được field nào bị trùng.

**Hậu quả:**
- Enumeration attack: thử register với email khác nhau → biết được email nào đã tồn tại
- Không disclose Prisma internals trong production

**Cách fix:**

```typescript
case 'P2002':
  status = HttpStatus.CONFLICT;
  message = 'A record with this information already exists';
  // Không trả về {target} cho attacker
  break;
```

**Trade-off:** Zero.

---

## Cross-Layer Issues

### CL-1: IDOR – Frontend gửi orderId, Backend không kiểm tra ownership

**Layers:** Frontend → API → Database
**File dự kiến:** Frontend order detail page, Backend order service
**Mô tả:** Frontend gửi `orderId` trong URL. Backend không verify user sở hữu order đó → User A xem được order của User B.

### CL-2: Tạo product không kiểm tra merchant đã APPROVED chưa

**File:** `api-service/src/app/product/product.controller.ts` – dòng 34
**Mô tả:** `@CheckStatus(RESOURCE_TARGETS.MERCHANT)` chỉ kiểm tra `operationalStatus`, không kiểm tra `approvalStatus`. Merchant REJECTED vẫn tạo được product.

---

## CI/CD Checks đề xuất

| # | Check | Tool |
|---|---|---|
| 1 | Secret Scanning | `git-secrets` / GitGuardian |
| 2 | Cấm console.log | ESLint rule `no-console` |
| 3 | SAST (detect SQL injection, XSS) | Semgrep |
| 4 | Dependency Audit | `npm audit` |
| 5 | Type Safety | Strict TypeScript mode |
| 6 | OWASP Top 10 | Custom ESLint rules |

---

## Sprint 1 tuần

| Ngày | Hành động | Issues |
|---|---|---|
| Day 1 | Fix #1 (OTP log) + #4 (missing guards) | Critical |
| Day 2 | Fix #2, #3 (rate limit + attempt lockout) | Critical |
| Day 3 | Fix #5 (race condition) + #7 (global throttler) | Major |
| Day 4 | Fix #6 (DTO) + #8 (error leakage) | Major |
| Day 5 | Fix CL-1 (IDOR) + CL-2 (product ownership) | Major |
| Day 6 | Setup CI/CD: secret scanning, ESLint, SAST | Preventive |
| Weekend | Load testing + pentest simulation | Verification |

---

## Top 3 issues nghiêm trọng nhất

**#1 – Issue #1: Log OTP ra console**
Đây là lỗi nghiêm trọng nhất vì nó bypass hoàn toàn OTP security. Không cần brute force – OTP nằm sẵn trong logs, ai đọc logs là chiếm được tài khoản.

**#2 – Issue #2: Không rate limit OTP request**
Không có rate limit → attacker spam OTP, gây harassment, tốn tiền SMS gateway. Đây là lỗi dễ fix nhưng impact lớn.

**#3 – Issue #3: Không giới hạn số lần thử OTP**
OTP 6 số = 1 triệu combinations. Không có lockout → brute force trong vài giờ là xong. Kết hợp với #2 thì attacker thoải mái thử.

---

## Files đã tạo

| File | Mục đích |
|---|---|
| `TASK1_CODE_REVIEW.md` | Báo cáo code review đầy đủ |

## Files cần sửa để fix

| File | Cần sửa gì |
|---|---|
| `api-service/src/app/otp/otp.service.ts` | Xóa OTP log, thêm rate limit, attempt tracking, transaction |
| `api-service/src/app/merchant/merchant.controller.ts` | Thêm JwtAuthGuard vào OTP endpoints |
| `api-service/src/main.ts` | Thêm ThrottlerModule |
| `api-service/src/app/merchant/dto/create-merchant.dto.ts` | Viết lại DTO không dùng mapped-types |
| `api-service/src/app/common/filters/http-exception.filter.ts` | Sanitize Prisma error messages |
| `api-service/src/app/product/product.controller.ts` | Thêm kiểm tra approvalStatus |
