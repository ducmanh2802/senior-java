# T2968R — Fact-check nội dung mới của T2968

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2968 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check nội dung MỚI của T2968 (3 câu được viết lại trong `git diff HEAD`): scenario-197 (PITR/DROP TABLE), scenario-198 (CPU spike/JFR/async-profiler), scenario-199 (webhook trùng).

Lỗi kỹ thuật đã sửa:
- scenario-198: câu "nếu luồng nền bị I/O wait hoặc spin, CPU mode bỏ sót" nói ngược cơ chế — thread đang spin (busy-loop) vẫn chạy trên CPU nên CPU mode KHÔNG bỏ sót; chỉ I/O wait / chờ khoá (blocked) mới bị CPU mode bỏ sót. Đã sửa "spin" → "chờ khoá (blocked)".

Không có lỗi ở scenario-197 và scenario-199: các API/flag đều đúng (pg_basebackup, archive_mode/archive_command, recovery_target_time, recovery_target_action='pause' + promote, pg_dump --table --data-only, INSERT ... ON CONFLICT DO NOTHING, inbound outbox + @Transactional, ShedLock, @Scheduled(fixedDelay), jcmd Thread.print, top -H, async-profiler -e wall, JFR settings=profile, jdk.ThreadCPUTime/jdk.ExecutionSample). Không có backtick/${}, không lẫn chữ nước ngoài.

Nghiệm thu: `node --check js/data/q-scenario.js` OK; `node scripts/validate.js` KHÔNG báo lỗi nào cho q-scenario.js (grep "q-scenario" rỗng). Lưu ý: validate toàn cục vẫn EXIT=1 do lỗi ở file của agent khác (q-java.js, q-security.js lỗi cú pháp; lessons/bugs/path related sai; index-light cũ) — thuộc quyền sở hữu khác, không sửa theo luật 3 AGENTS.md.
