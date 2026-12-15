# T3739R — Fact-check nội dung mới của T3739

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3739 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (theo id):
- qz-db-952 (db/lead, multi): xóa 2 GUC bịa `xid_warn_limit` và `xid_stop_limit` (PostgreSQL không có tham số này). Thay bằng mô tả đúng: khi tuổi txid cũ nhất tiến gần ngưỡng wraparound (~2 tỷ transaction), PostgreSQL từ chối transaction ghi mới (chỉ cho đọc), báo "database is not accepting commands to avoid wraparound data loss"; autovacuum freeze được kích hoạt khẩn cấp khi gần `autovacuum_freeze_max_age` (mặc định 200 triệu).

Các câu qz-db-951, qz-db-953–qz-db-960 đã fact-check kỹ cơ chế PostgreSQL (REPEATABLE READ write-write conflict → 40001, Backward Scan index ASC cho ORDER BY DESC, partial index + INCLUDE, pg_advisory_xact_lock giải phóng khi tx kết thúc, PgBouncer transaction vs session pooling, UPDATE có điều kiện chống lost update, hot_standby_feedback + replication slot) — đúng kỹ thuật, không sửa. Không có ký tự Trung/Nhật/Hàn lẫn vào, không backtick trong template literal, id qz-db-951..960 không trùng với nội dung đã có.

Không chạy được `node scripts/build-light-index.js`: crash tại `js/data/q-devops.js:24966` (`ReferenceError: actuator is not defined` do template literal `${actuator}` của agent khác, file không thuộc quyền sở hữu task này, AGENTS.md §3 không được sửa). Do đó `index-light.js` vẫn hiển thị "đã cũ" trong `node scripts/validate.js` — lỗi này nằm ngoài file sở hữu (quiz-spring.js không báo lỗi validate). `node scripts/verify-staged.sh HEAD` → OK.
