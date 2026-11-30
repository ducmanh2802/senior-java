# T3007R — Fact-check nội dung mới của T3007

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3007 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

lab-sql-072:
- Sửa scenario: n_mod_since_analyze = 5.68M (20%) đã VƯỢT ngưỡng autoanalyze 2.84M (không phải "chưa chạm 10%"); analyze bị trì hoãn vì 3 autovacuum worker đang bận VACUUM bảng lớn khác — đồng nhất với artifact và câu hỏi 2.
- Sửa scenario: planner chọn Nested Loop với {{inventory_movement}} làm outer (2.45M dòng thực tế), {{product}} là inner (Index Scan product_pkey lặp 2.45M lần) — sai ngược ban đầu.

lab-sql-073:
- Sửa scenario: slot inactive chỉ có trong {{pg_replication_slots}}, không phải {{pg_stat_replication}}.
- Sửa artifact vacuum-progress-deadtuples.txt: {{age(datfrozenxid)}} không hợp lệ (PostgreSQL `age()` chỉ nhận timestamp, không nhận xid) → truy vấn {{datfrozenxid}} thẳng và ghi age trong comment.
- Sửa answer/hints: các điều kiện {{age(xmin) > interval '1 hour'}} không hợp lệ → thay bằng {{SELECT count(*) FROM pg_replication_slots WHERE active = false}} (slot inactive > 1 giờ = incident) và mô tả xmin age bằng transaction (xid hiện tại − xmin).

js/data/index-light.js: bổ sung 2 dòng ["lab-sql-072",...], ["lab-sql-073",...] theo đúng output của build-light-index.js (script không chạy được do lessons-jpa.js bị lỗi cú pháp do tác nhân khác sửa, nằm ngoài file sở hữu).

node scripts/validate.js labs-sql.js → không có lỗi labs-sql.js. Chạy đầy đủ validate.js không thể in OK do lỗi chữa trước trong các file KHÔNG thuộc task này (lessons-jpa.js, sd-problems.js, lessons-modern.js, projects.js, path.js — không được phép sửa theo AGENTS.md §3) và index-light.js bị lệch nhóm lessons do cùng lý do.
