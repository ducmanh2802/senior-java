# T2962R — Fact-check nội dung mới của T2962

Status: DONE
Agent: opencode
Owns: `js/data/labs-sql.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2962 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 bài mới của T2962 (lab-sql-068, lab-sql-069). Kiến thức đúng cả hai; chỉ sửa 1 lỗi số liệu tự mâu thuẫn ở lab-068.

- lab-sql-068 — sửa mâu thuẫn số connection: scenario ghi pool tối đa 512 (16×32) nhưng artifact cộng lại 536 (512 active-Lock + 18 idle + 6 giữ lock) → bất khả thi và đá nhau với "pool cạn". Đã hoà về đúng 512 tổng: 505 query app chờ (AccessShareLock f 470 + RowExclusiveLock f 35) + 1 migration = 506 active-Lock + 6 giữ lock = 512, 0 idle (pool cạn). Cập nhật đồng bộ: title, comment + row pg_stat_activity, bảng + comment pg_locks, questions[1], answer (tóm tắt + 2 gạch đầu dòng + "Trả lời miệng"), rubric[1]. (470 giữ nguyên, 41→35; 511→505; 512→506; bỏ dòng idle 18, "(3 rows)"→"(2 rows)".)
- lab-sql-069 — không có lỗi kiến thức. Xác nhận đúng: BitmapOr chỉ dựng được khi MỖI nhánh OR có index condition khớp (một vế bọc lower() làm cả OR về Seq Scan); lower() IMMUTABLE nên tạo được expression index, date_trunc/now STABLE; expression index cần ANALYZE; VALIDATE CONSTRAINT dùng ShareUpdateExclusiveLock (không chặn đọc/ghi); UNION khử trùng. Số liệu EXPLAIN mang tính minh hoạ (cost/buffers lệch do thống kê cũ — đúng bản chất bài về planner), không phải lỗi kiến thức.
- Markup/backtick/`${`: sạch (validator không báo lỗi labs-sql.js). `node --check js/data/labs-sql.js` → OK.
- Lưu ý: `node scripts/validate.js` hiện còn nhiều lỗi từ file của task KHÁC chưa commit (lessons-security.js lỗi cú pháp, q-soft.js trùng id, lessons-jvm/lessons-banking… , index-light.js cũ). KHÔNG có lỗi nào thuộc labs-sql.js. Không chạy build-light-index.js (file của integrator, các task khác đang dở dang).
