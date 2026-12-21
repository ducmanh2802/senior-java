# T4197R — Fact-check nội dung mới của T4197

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4197 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.

Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.

CHÍ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.

Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.

Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fixed `lesson-modern-030`:
- Fixed currency unit: guard `1_000_000_000L` changed from "một tỷ đồng" to "1 tỷ cent, tức 10 tỷ đồng" (field is `amountCents` in cents)
- Clarified exhaustiveness: sealed interface + switch exhaustive enforces handling all variants; removed mention of "bắt buộc ... hoặc if-else"

Fixed `lesson-modern-031`:
- No syntax/content errors found (check "chờ thành công" and "stream can" phrases already absent from file)

Kiểm tra: `node --check` OK; `node scripts/validate.js` không báo lỗi cho file của task; `node scripts/check-owned.js tasks/T4197R-review.md` → `check-owned: OK`.