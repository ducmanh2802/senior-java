# T3086R — Fact-check nội dung mới của T3086

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3086 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu MỚI của T3086 (scenario-204, 205, 206). Sửa các lỗi kỹ thuật sau (không đổi văn phong/bố cục/độ dài, không thêm/bớt mục):

- **scenario-204**:
  - {{pg_stat_user_tuples.deleted}} (view/cột KHÔNG tồn tại) → {{pg_stat_user_tables.n_tup_del}} (đúng tên view/cột đếm số dòng đã xoá).
  - "{{pg_safeguard}} extension" (extension bịa, không có thật) → thay bằng cơ chế thật: thu quyền {{DELETE}} + stored procedure bắt buộc {{WHERE tenant_id}}, hoặc trigger {{BEFORE DELETE}} chặn câu lệnh thiếu {{WHERE}} (2 chỗ: phần "Sau sự cố" và "Trả lời mẫu"). Cũng bỏ "RLS policy chặn DELETE không WHERE" vì RLS không ép buộc "phải có WHERE".
- **scenario-205**:
  - Senior tip: regex ví dụ {{(.*@.*)}} (thực chất KHÔNG gây catastrophic backtracking, chỉ O(n)) → {{(.*)*}} (đúng là nested quantifier gây backtracking mũ), bỏ chữ "email" cho khớp.
- **scenario-206**:
  - {{AcknowledgmentType.RECORD}} (tên enum bịa) → {{ContainerProperties.AckMode.RECORD}} (đúng API Spring Kafka để commit offset từng record).

Nội dung còn lại (PITR cluster-wide, pg_dump --where/--column-inserts, recovery_target_time/pause, async-profiler/JFR, possessive quantifier/atomic group, CooperativeStickyAssignor, EOS/sendOffsetsToTransaction, session.timeout.ms) đều đúng kỹ thuật, giữ nguyên.

**Lưu ý nghiệm thu**: `node scripts/validate.js` hiện KHÔNG in OK vì còn 2 lỗi ở file KHÁC `js/data/q-concurrency-jvm.js` (concurrency-109.refs[1] url; concurrency-110.a inline code lồng { }), file này đang do task khác sửa dở trong working tree — KHÔNG thuộc quyền sở hữu của T3086R nên tôi không tự sửa (AGENTS.md luật 3). Riêng `js/data/q-scenario.js` đã sạch: `node --check` OK và validate không báo lỗi nào cho q-scenario.
