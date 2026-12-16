# T3855R — Fact-check nội dung mới của T3855

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3855 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 7 câu thêm (diff vs HEAD) trong `js/data/q-spring-data.js`: đều đúng kỹ thuật (Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15) — ArchUnit cấm @Data/@EqualsAndHashCode trên @Entity, fail_on_pagination_over_collection_fetch + keyset pagination, tách query tránh OOM, commit theo chunk CSV, snapshot JSON DTO + tắt OSIV, rủi ro migrate production, read-only chỉ bật method chỉ đọc. Không lỗi markup (không backtick, `${`), không từ nước ngoài lẫn vào. File không cần sửa.
node scripts/validate.js → OK. node scripts/check-owned.js → OK (js/data/q-spring-data.js).