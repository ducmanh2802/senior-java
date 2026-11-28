# T2928R — Fact-check nội dung mới của T2928

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2928 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong `js/data/q-system-design.js` (theo id, T2928 mới thêm):
- architecture-087: "mỗi service cần **minimum** 2 replica" → "tối thiểu 2 replica" (chữ nước ngoài lẫn vào).
- architecture-089:
  - ADR mẫu: "Du(+):" → "Đức(+):" (lỗi gõ, phải là từ "Tích cực").
  - ADR mẫu: "p99 độ trễ dưới 100 mili giây **đúng cam kết**" → "độ trễ p99 **thường** dưới 100 mili giây" (MSK SLA chỉ cam kết uptime, không cam kết độ trễ p99 — sai kỹ thuật).
  - ADR mẫu: "bắt đầu **gói developer**" → "bắt đầu với **cấu hình nhỏ**" (MSK không có gói tên "developer"; đồng thời bỏ chữ nước ngoài).
  - Bảng trade-off: "Thời gian triển khai ... **Quelques heures**" → "**vài giờ**" (lỗi pháp ngữ, không phải tiếng Việt).
  - Ví dụ: "**gói starter** ba trăm USD/tháng" → "**khoảng** ba trăm USD/tháng" (MSK không có gói tên "starter"; bỏ chữ nước ngoài).

Không có lỗi kiến thức khác (Java 17/21, Spring Boot 3, Hibernate 6, PostgreSQL 15, Kafka 3.x — các khái niệm expand/contract, Strangler Fig, ArchUnit, Modulith, ADR đúng chuẩn). Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD.

validate.js: `node --check js/data/q-system-design.js` OK; validate không báo lỗi nào cho `q-system-design.js` (id định dạng, topic sở hữu, level, refs, markup ~~~/{{}}/backtick đều sạch).

Còn lại 2 lỗi trong validate toàn repo, **ngoài quyền sở hữu của task này (không được sửa theo AGENTS.md mục 3)**:
- `q-frontend.js`: lỗi cú pháp (backtick trong template literal của câu frontend-038 — WIP của task khác) làm `build-light-index.js` crash.
- `index-light.js`: "đã cũ" — hậu quả của lỗi trên, không thể sinh lại. Nếu team sửa `q-frontend.js`, chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` sẽ in OK.