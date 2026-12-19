# T4100R — Fact-check nội dung mới của T4100

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4100 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- microservices-025: xóa ký tự Hán "封好" ở dòng 14702 (giờ là dòng ~23xx), thay bằng "gói gọn"; sửa config sai transaction.id.timeout.ms → transaction.timeout.ms, transaction.id.expire.ms → transaction.max.timeout.ms
- microservices-026: sửa "Tóm tóm tóm tắt" → "Tóm tắt"; xóa "受限" (Hán) → "bị giới hạn"; sửa max.in.flight.requests.perconnection → max.in.flight.requests.per.connection; sửa "quừa add" → "quên add"; thêm dấu backtick đóng cho template literal a:
- microservices-027: sửa "Tóm tóm tóm tắt" → "Tóm tắt"; thêm dấu backtick đóng cho template literal a:
- Xóa 3 bản trùng id microservices-025/026/027 ở cuối file (trùng với bản đã có từ trước)
- Thêm dấu backtick đóng và `);` cho template literal a: của microservices-025, 026, 027 (sửa lỗi cú pháp "Unexpected identifier")
