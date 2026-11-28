# T2920R — Fact-check nội dung mới của T2920

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2920 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- testing-094: sửa **cơ chế nói ngược** về thứ tự upgrade client theo compatibility rule (đối chiếu docs Confluent Schema Registry):
  - BACKWARD: đổi "Producer deploy trước, consumer deploy sau" → **"Consumer deploy trước, producer deploy sau"** (BACKWARD = consumer đọc được data cũ ⇒ nâng consumer trước).
  - FORWARD: đổi "Consumer deploy trước, producer deploy sau" → **"Producer deploy trước, consumer deploy sau"** (FORWARD = data mới đọc được bằng schema cũ ⇒ nâng producer trước).
  - FORWARD field rules: sửa "Xoá field = OK. Thêm field bắt buộc không default = FAIL" → **"Thêm field mới = OK. Xoá field có default = OK, xoá field bắt buộc không default = FAIL"** (thêm field là forward-compatible; chỉ xoá field bắt buộc không default mới FAIL).
- testing-092, testing-093, testing-095: rà soát các claim kỹ thuật (KRaft 3.3+, cp-kafka 7.6.0, `KAFKA_PROCESS_ROLES`, `@MockitoBean`/`MockReset.AFTER` thay `@MockBean` từ Boot 3.4, `@AutoConfigureTestDatabase(replace=Replace.ANY)` mặc định, JFR `-XX:StartFlightRecording`, `jdk.JavaMonitorEnter`, `TESTCONTAINERS_RYUK_DISABLED`, `@ResourceLock`/`@Isolated`, buf breaking) — đều đúng, không sửa.
- Không sửa nội dung ở HEAD (block cũ dòng ~10840 giữ nguyên). `node --check` OK; `node scripts/validate.js` → OK (cảnh báo path.js là có sẵn, không liên quan file này).
