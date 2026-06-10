# TASK 1 - Code Review & Critical Issue Analysis

## Phần 1 – What You Have Done (Cách làm)

### Implementation Details

Đã đọc toàn bộ codebase và phát hiện các vấn đề nghiêm trọng có thể xảy ra trong production.

**Các issues đã phát hiện:**

| # | Issue | Severity | File |
|---|-------|----------|------|
| 1 | OTP bị log ra console | Critical | api-service/src/app/otp/otp.service.ts |
| 2 | Không rate limit trên OTP request | Critical | api-service/src/app/otp/otp.service.ts |
| 3 | OTP verify không giới hạn số lần thử | Critical | api-service/src/app/otp/otp.service.ts |
| 4 | OTP endpoints không có guard | Critical | api-service/src/app/merchant/merchant.controller.ts |
| 5 | Race condition khi verify OTP | Major | api-service/src/app/otp/otp.service.ts |
| 6 | Mass assignment trong DTO | Major | api-service/src/app/merchant/dto/create-merchant.dto.ts |
| 7 | Không có global rate limiter | Major | api-service/src/main.ts |
| 8 | Error messages leak thông tin | Minor | api-service/src/app/common/filters/http-exception.filter.ts |

**Cross-layer issues:**
- CL-1: IDOR - Frontend gửi orderId, Backend không kiểm tra ownership
- CL-2: Tạo product không kiểm tra merchant đã APPROVED chưa

### Pattern Adherence

Tuân thủ architecture pattern có sẵn trong codebase:
- NestJS guards và decorators cho authentication/authorization
- Prisma ORM cho database operations
- DTO pattern với class-validator cho input validation
- Exception filters cho error handling

### Testing & Verification

- Manual code review toàn bộ files liên quan đến OTP và authentication
- Kiểm tra các endpoint public có guard hay không
- Verify race condition bằng cách phân tích code flow

---

## Phần 2 – Technical Justification (Tại sao)

### Decision Making

**Tại sao OTP issues được ưu tiên cao nhất?**

OTP là cái cổng đầu tiên của hệ thống. Nếu attacker bypass được OTP, họ có thể:
- Chiếm tài khoản người dùng
- Tạo merchant accounts giả
- Spam SMS cho nạn nhân

**Tại sao phân loại Critical/Major/Minor?**

- Critical: Có thể bị khai thác ngay, gây thiệt hại trực tiếp
- Major: Cần điều kiện kèm theo mới khai thác được
- Minor: Thông tin bị leak nhưng chưa gây hại ngay

### Security & Stability

**Các measures đã đề xuất:**

1. **OTP Security:**
   - Xóa log OTP hoặc chỉ log trong dev environment
   - Rate limiting: max 5 requests/15 phút
   - Attempt limiting: max 10 lần verify, sau đó khóa
   - Thêm JwtAuthGuard cho OTP endpoints

2. **Race Condition:**
   - Dùng Prisma transaction để đảm bảo atomicity
   - Check-then-update phải trong cùng một transaction

3. **DTO Validation:**
   - Không dùng mapped-types, viết DTO riêng
   - Whitelist fields thay vì blacklist

4. **Error Handling:**
   - Sanitize Prisma error messages
   - Trả về generic error không leak internal details

### Engineering Trade-offs

**Những gì đã làm:**
- Phân tích 8 issues chính với impact rõ ràng
- Đề xuất fix cụ thể cho từng issue
- Xác định top 3 issues nghiêm trọng nhất

**Những gì chưa làm (do giới hạn thời gian):**
- Exploit scenarios chi tiết: cần thêm thời gian để mô phỏng attack vectors
- Sprint plan chi tiết: có thể implement trong 1 tuần nếu ưu tiên Critical trước
