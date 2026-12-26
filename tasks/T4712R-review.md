# T4712R — Fact-check nội dung mới của T4712

Status: DONE
Agent: opencode
Owns: `js/data/lessons-architecture.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4712 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review bài 023 (DDD chiến lược) và 024 (CQRS thực tế) trong `js/data/lessons-architecture.js`. Không có lỗi kỹ thuật/markup/chữ nước ngoài trong phần mới:
- 023: mã ISO 4217 (VND 704, USD 840, EUR 978, JPY 392), scale tiền tệ, parsing số/thập phân, mapping trạng thái ACL, block `~~~json`/`~~~seq` đều đúng.
- 024: outbox, at-least-once, version buffering, StockProjector, block `~~~seq` đều đúng.
- Không có backtick/`${` lẻ; `~~~` cân bằng 4 cặp hợp lệ.
- `node --check`: OK. Không có ký tự Trung/Nhật/Hàn trong diff mới.
- `node scripts/test-lessons.js lesson-architecture-023` → PASS 3/3 (6/6).
- `node scripts/test-lessons.js lesson-architecture-024` → PASS 3/3 (6/6).
- `node scripts/build-light-index.js`: OK (index-light.js 733.7 KB).
- `node scripts/validate.js`: không báo lỗi nào về `lessons-architecture.js` (các lỗi còn lại thuộc `lessons-osnet.js`/`path.js` — file không sở hữu, cấm sửa).
