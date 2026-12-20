# T4123R — Fact-check nội dung mới của T4123

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4123 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check `js/data/q-english.js` (đoạn mới T4123, 4 câu `english-347`…`english-350`). Không thêm/xoá/câu nào, id giữ nguyên.

- `english-347` (connection pool exhaustion): không có lỗi kỹ thuật — HikariCP `connectionTimeout`/`queryTimeout`, chỉ mục, replica đọc, tách pool đều đúng. Giữ nguyên.
- `english-348` (CDN/read replica eventual consistency): sửa `externe` (Pháp) → `ngoài hệ thống` ở mục "Lỗi thực tế". Nội dung CAP/invalidation/TTL đúng.
- `english-349` (3-point estimation): không có lỗi kỹ thuật — công thức `(O + 4M + P) / 6`, contingency 15–25%, fallback con người đều hợp lý. Giữ nguyên.
- `english-350` (deadline compliance/schema): sửa `schrift` (German) → `xác nhận bằng văn bản` ở Tóm tắt và ở bullet "Cách bảo vệ nhóm"; sửa `strictly` → `chặt chẽ` ở mục "Cơ chế hoạt động". Nội dung 3 lựa chọn/ReportEngine đúng.

Kiểm tra: `node --check js/data/q-english.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4123R-review.md` → `check-owned: OK`. Không commit/push.
