# T3987 — 2 bài system design mức mid: OTP/SMS và theo dõi vận đơn

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`

2 bài mức mid theo schema các bài có sẵn (đọc bài mid fintech vừa thêm ở T3959 để thống nhất): (1) dịch vụ gửi OTP qua SMS cho nhà mạng hư cấu: rate limit theo số điện thoại, TTL, chống brute-force, retry nhà cung cấp SMS, idempotency; (2) theo dõi trạng thái vận đơn cho công ty logistics hư cấu: event từ bưu cục, Kafka, cập nhật trạng thái theo thứ tự, API tra cứu, cache. Số liệu ước lượng cụ thể. Công ty hư cấu.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 bài system design mức mid:
- sd-126: Dịch vụ gửi OTP qua SMS cho nhà mạng (telco) - rate limit, TTL, chống brute-force, retry provider, idempotency, circuit breaker
- sd-127: Theo dõi trạng thái vận đơn cho công ty logistics - event từ bưu cục, Kafka, cập nhật thứ tự, API tra cứu, cache, tiered storage
Reviewed-by: kilo (T3987R)
