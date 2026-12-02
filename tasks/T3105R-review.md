# T3105R — Fact-check nội dung mới của T3105

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3105 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ file sở hữu js/data/q-system-design.js):
- architecture-094: `validationQuery` không phải thuộc tính của HikariCP (thuộc Tomcat/DBCP) → đổi thành `connectionTestQuery`.
- architecture-094: `pg_last_replay_lsn()` không phải hàm PostgreSQL thực sự → đổi thành `pg_last_wal_replay_lsn()`.
- architecture-093, architecture-095: không có lỗi kiến thức (Resilience4j decorator stacking, trạng thái CB, HikariCP params, pg_stat_replication lag, ngưỡng rollback canary đều đúng).

validate.js cho q-system-design.js: không báo lỗi.
Không thể chạy node scripts/build-light-index.js nên index-light.js vẫn cũ: build-light-index.js crash ở q-kotlin.js (lỗi cú pháp trong working tree, sạch tại HEAD, không phải file của task này → không được sửa). validate.js còn báo lỗi ở q-kotlin.js, q-concurrency-jvm.js (cũng sạch tại HEAD, không phải file sở hữu) ngoài index-light.js cũ — chờ integrator khôi phục/sửa các file khác.
