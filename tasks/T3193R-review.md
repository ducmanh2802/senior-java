# T3193R — Fact-check nội dung mới của T3193

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3193 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- scenario-057 (q-scenario.js): `### Trả lời mẫu khi phỏng vấn` thêm mới bị sai chủ đề — nội dung nói về truy vấn chậm (EXPLAIN ANALYZE, index, keyset pagination) ngay dưới ví dụ về {{@Transactional}} self-invocation + checked exception không rollback. Đã thay bằng đáp án đúng chủ đề: gọi qua `this` bỏ qua proxy, exception checked nên Spring commit, sửa bằng @Transactional lên method public/controller, chuyển sang unchecked hoặc rollbackFor, test tích hợp assert rollback, job đối soát PAID ↔ stock_movement.
- Các `### Trả lời mẫu khi phỏng vấn` khác mà T3193 thêm (scenario-058…scenario-082, 25 block): đã kiểm tra kỹ thuật — đúng Spring Boot 3, Hibernate 6, PostgreSQL 15, Kafka 3.x, K8s, AWS; không có API/flag bịa, số liệu vô căn cứ, cơ chế ngược, lỗi markup (không backtick, không `${`) hay chữ nước ngoài.
- `node scripts/build-light-index.js` đã chạy, `node --check js/data/q-scenario.js` OK.
- `node scripts/validate.js`: không báo lỗi nào từ js/data/q-scenario.js. Lỗi còn lại (q-security.js flow ~~~flow, lessons-nextjs.js sai track, related-index.js cũ, path.js bài học không trong PATH) nằm trong file sở hữu của task khác, không sửa theo AGENTS.md mục 3.
