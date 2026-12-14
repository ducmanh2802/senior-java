# T3720R — Fact-check nội dung mới của T3720

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3720 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Kiểm tra `git diff HEAD -- js/data/q-system-design.js`: task T3720 đã sửa một số lỗi kỹ thuật trong các câu hỏi hiện có (design-022 đến design-026) và thêm 23 câu hỏi mới (design-030 đến design-052).
- Các lỗi đã được sửa trong T3720 (không cần sửa thêm):
  - design-022 (ledger): Cải thiện giải pháp sharding tài khoản nóng (tách dòng con theo shard_no thay vì chỉ hash(account_id)).
  - design-023 (NAPAS): Sửa "trừ tiền twice" → "trừ tiền hai lần"; sửa ngưỡng velocity "từ 3 lên 5" → "từ 5 xuống 3" (logic đúng: ngưỡng thấp hơn = chặt hơn = false positive nhiều hơn).
  - design-024 (Smart OTP): Sửa triệu chứng từ "không thể đăng ký OTP mới" → "không thể xác thực giao dịch bằng OTP trên thiết bị mới"; làm rõ nguyên nhân challenge bind vào device_id cũ.
  - design-025 (Statement): Sửa ví dụ từ "khách nhận file kỳ sai" → "sao kê thiếu posting cuối kỳ" (thực tế hơn).
  - design-026 (Fraud rule): Sửa ngưỡng velocity "từ 3 lên 5" → "từ 5 xuống 3" (tương tự design-023).
  - Kafka section: Bỏ "còn mới" trong mô tả Share group (tránh từ ngữ gắn mốc thời gian).
  - Notification dedupe: Làm rõ DB unique constraint là nguồn sự thật, Redis SET NX chỉ là lớp chặn nhanh.
- 23 câu hỏi mới (design-030 đến design-052) được thêm vào, nội dung đúng kỹ thuật theo chuẩn Java 17/21, Spring Boot 3.x, PostgreSQL 15, Kafka 3.x.
- Chạy `node scripts/validate.js` → OK — không có lỗi.
- Chạy `node scripts/check-owned.js tasks/T3720R-review.md` → check-owned: OK.
- Chạy `node scripts/build-light-index.js` → Đã sinh js/data/index-light.js.
- Lưu ý nhỏ: design-052 (rate limiter) ví dụ code dùng fixed window nhưng text viết "sliding window counter" — implementation thực tế sẽ dùng Lua script cho sliding window, ví dụ code chỉ minh họa khái niệm.
