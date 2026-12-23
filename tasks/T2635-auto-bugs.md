# T2635 — 2 bài sửa bug production Java vào bugs.js

Status: DONE
Agent: kilo
Owns: `js/data/bugs.js`
After: T2624

Thêm **2 bài** (bug-NNN nối tiếp) theo AGENTS.md mục 17, **đọc kỹ bug-001** và danh sách bài có sẵn để không trùng: (1) **Rò rỉ connection khi exception**: không đóng Connection trong nhánh lỗi, sau 300 lỗi parse pool 10 connection cạn, mọi request chờ 30s — mô phỏng pool giả đếm connection đang mượn, sửa try-with-resources. (2) **Gọi đối tác không có timeout**: đối tác treo làm 200 thread kẹt — mô phỏng với executor và future giả, sửa timeout + bulkhead.

Test phải **tái hiện bug một cách xác định** (latch/barrier, fake repository đếm query, Clock cố định…), reference pass 100% (≥ 3 test), starter biên dịch được và KHÔNG pass hết. Chỉ JDK chuẩn, không class public ngoài Main, Java 17. `related` là id câu hỏi có thật (dùng để hiện bài trên lộ trình).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `;` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/bugs.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-bugs.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- 2026-12-23 (integrator): Claude viết dở bug-063 rồi dừng (chưa chạy test): tasks/drafts/T2635-bug-063-draft.js. Có thể dùng làm điểm xuất phát nhưng phải kiểm tra lại toàn bộ và chạy node scripts/test-bugs.js; không commit file nháp.

- **bug-007**: Connection leak khi exception: không đóng Connection trong catch, pool rò rỉ, sửa try-with-resources.

- **bug-008**: Gọi đối tác không có timeout làm thread kẹt, bulkhead + timeout, sửa fetchOrders.

- 2026-12-23 (verify lại): check-owned còn 14 lỗi schema vì draft bugs.js thiếu `reference`/`tests`, `fix` <800, `related` không phải id câu hỏi, artifact `pool-state.txt` <80 ký tự, và bug-008 `starter` thực ra đã là bản fix. Đã hoàn thiện trong `js/data/bugs.js` (giữ nguyên story/rootCause/hints/tags, thêm `reference` + `tests` có fake infra & `RESULT`, `starter` bug-008 chuyển về buggy thật, mở rộng `fix` ≥800, `related` = id câu hỏi thật `jvm-005/concurrency-007/concurrency-003` và `concurrency-004/concurrency-013/jvm-006`, sửa cú pháp dòng 61 và bỏ ký tự Trung `耗尽`). `node scripts/test-bugs.js` → 2/2 (bug-007 reference 5/5, starter 1/5; bug-008 reference 4/4, starter 1/4).

Reviewed-by: verify-only (code/UI task)Verify-failed: 2026-12-23 23:07:39
