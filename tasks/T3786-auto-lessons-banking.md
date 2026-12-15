# T3786 — 2 bài học (banking) vào lessons-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-banking.js`
After: T3701

Thêm **2 bài học mới** (track `banking`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Sổ cái double-entry — bài tập ghi bút toán nợ/có, kiểm tra cân bằng, không cho số dư âm; (2) Đối soát — bài tập so khớp 2 danh sách giao dịch (nội bộ vs đối tác) theo mã tham chiếu, phân loại khớp / lệch số tiền / chỉ có một bên.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài (id/order nối tiếp 44 -> 45, 46; đếm id trong file trước/sau: 44 -> 46, không mất mục nào): lesson-banking-045 (order 45, senior, 35 phút), lesson-banking-046 (order 46, senior, 35 phút). Mỗi bài: goals, body >= 2500 ký tự kết bằng "### Liên hệ phỏng vấn", 1 bài tập Java thuần tự chấm (tests 8 và 5 case), 4 câu check, related là id có thật (045: banking-003, banking-001; 046: banking-005, banking-024).
- Vòng 9 đã bão hoà các góc cơ bản (đã có: sổ cái kép cơ bản 005/015/017, batch nguyên tử 039, đa tiền tệ 021/023, khoá kỳ 025, trạng thái tài khoản 037; đối soát cơ bản 002, tolerance 016/020, đa tập trùng ref 038, ba bên 024, số dư 026, thẻ 044, sub-ledger vs GL 042, streaming 040). Chọn góc CHƯA CÓ: (1) 045 = kiểm kê cuối ngày — trial balance toàn cục + rebuild số dư từ nhật ký để phát hiện cache lệch, delta gộp cùng tài khoản trong một giao dịch, txId không bị đốt khi từ chối; (2) 046 = đối soát cổng thanh toán tách phí gross/net — phân loại fee mismatch kèm feeDiffTotal có dấu, bẫy biểu phí đổi giữa ngày, không nới tolerance.
- Nghiệm thu: node --check OK; node scripts/build-light-index.js đã chạy; node scripts/validate.js -> OK — không có lỗi (cảnh báo còn lại là của file khác: frontend-047..049, PATH, related/search index cũ); node scripts/test-lessons.js -> Lesson exercises OK: 670/670; node scripts/check-owned.js tasks/T3786-auto-lessons-banking.md -> check-owned: OK. Không commit.
Reviewed-by: kilo (T3786R)
