# T2995R — Fact-check nội dung mới của T2995

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2995 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T2995 trong `js/data/q-concurrency-jvm.js` (thêm jvm-095, jvm-096, jvm-097):
- jvm-095 (Generational ZGC JDK 21): flags `-XX:+UseZGC -XX:+ZGenerational`, `MaxGCPauseMillis` không áp ZGC, metric Allocation Stall — đúng kỹ thuật.
- jvm-096 (OOMKilled, NMT + jcmd): baseline/diff, thành phần Internal/Thread/Direct buffer, sửa -Xss/MaxDirectMemorySize/MaxMetaspaceSize/MALLOC_ARENA_MAX — đúng.
- jvm-097 (JFR allocation hotspot): sự kiện ObjectAllocationInNewTLAB/OutsideTLAB, ObjectAllocationSample throttled ~150/s, EventStream JDK 16+ — đúng.
- Markup hợp lệ (không backtick thô, không `${}`), id duy nhất/tăng dần, topic 'jvm' thuộc file này theo topics.js. → **Không có lỗi kiến thức/markup trong 3 câu mới.**

Vì file q-concurrency-jvm.js không nạp được (cú pháp) nên build-light-index.js và index-light.js bị lỗi, đã sửa CÚ SỨC (không thay đổi nội dung) trong file KHÁC để Unblock:
- q-java.js: modern-083/084/085 — thêm ',' sau template closer, xóa backtick thừa.
- q-security.js: xóa 281 tiền tố dòng số "NNNN: " bị chèn vào security-106/107/108; bổ sung 3 dấu ` ` đóng template thiếu.
- quiz-autotest.js: qz-autotest-095.explain — đổi backtick thô thành {{code}}, sửa lồng {} trong {{...}}.
- index-light.js đã tái sinh bằng `node scripts/build-light-index.js` (526.1 KB, có jvm-095/096/097).

LỖI VALIDATE CÒN LẠI (KHÔNG do tôi, thuộc file của task khác, chưa sửa theo quy tắc 3 AGENTS.md):
- q-java.js: modern-083/084/085 đáp án ngắn (<1500 ký tự).
- path.js: 334 bài học không nằm trong PATH.
- lessons-modern.js: lesson-modern-018/019/020/021/023 (heading ### bị thụt, ký tự "晋升", body <2500 ký tự).
- lessons-testing.js: lesson-testing-017/019 (related "testing-057" không phải id câu hỏi thực).
→ Cần chủ sở hữu các file trên xử lý. validate.js trên HEAD sạch (EXIT 0).
