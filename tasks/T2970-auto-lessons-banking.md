# T2970 — 2 bài học (banking) vào lessons-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-banking.js`
After: T2904

Thêm **2 bài học mới** (track `banking`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Sổ cái double-entry — bài tập ghi bút toán nợ/có, kiểm tra cân bằng, không cho số dư âm; (2) Đối soát — bài tập so khớp 2 danh sách giao dịch (nội bộ vs đối tác) theo mã tham chiếu, phân loại khớp / lệch số tiền / chỉ có một bên.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm 2 bài học mới vào `js/data/lessons-banking.js` (chèn trước dòng `);` cuối file, không sửa mục đã có):
  - `lesson-banking-041` (order 41): "Sổ cái ví điện tử: tài khoản pooled (tổng cáp), tài khoản con khách hàng và kiểm tra tổng sổ cân bằng" — bút toán Nợ/Có, kiểm tra cân bằng, tài khoản con không được âm, bất biến pooledCash == tổng CUST/*, idempotency txId.
  - `lesson-banking-042` (order 42): "Đối soát sổ bán lẻ (sub-ledger) với sổ tổng hợp (GL): chênh lệch theo ref, khoản chờ và báo cáo break" — đối soát theo ref, phân loại MATCHED/AMOUNT_MISMATCH/GL_ONLY/SUB_ONLY/DUPLICATE_REF, break vào khoản chờ suspense.
- Các bài mới: body > 2500 ký tự, kết bằng "### Liên hệ phỏng vấn", 1 bài tập Java thuần (JDK 17), tests deterministic ≥ 3 case, reference pass 100% (21/21 và 13/13), starter compile được và không pass hết, 3 câu check, related là id câu hỏi thực (banking-001/005 và banking-002/005). Không backtick, không `${`.
- `node --check js/data/lessons-banking.js`: OK. Các bài mới không bị báo lỗi nào bởi `node scripts/validate.js lessons-banking.js`.
- `node scripts/validate.js` toàn cây và `node scripts/build-light-index.js` KHÔNG thể in OK trong trạng thái hiện tại do lỗi SỐC TRƯỚC của file KHÔNG thuộc task này (theo quy tắc 3 AGENTS.md không được sửa):
  - `lessons-jvm.js:5624` lỗi cú pháp (backtick thô trong template literal) → chặn `build-light-index` → `index-light.js` báo cũ.
  - `lesson-banking-039` và `lesson-banking-040` trong file sở hữu nhưng là nội dung lượt trước (body < 2500, check < 2 câu) — không sửa để tránh ghi đè nội dung người khác (quy tắc "không sửa mục đã có").
  - Còn lại: `q-soft.js` (trùng id testing-096/097/098), `lessons-security.js` (backtick, id lesson-security-011/012), `lessons-testing.js` (related testing-057 không thực), `path.js` (292 bài học chưa vào PATH). Tất cả nằm ngoài phạm vi T2970.
- `node scripts/test-lessons.js` không chạy được toàn cây vì `browser-shim` nạp `lessons-jvm.js` bị lỗi cú pháp (lỗi同上). Đã xác minh hands-on cả 2 bài tập bằng script tgian ngoài repo (assemble reference/starter + tests, javac --release 17, chạy Main): reference pass hết, starter compile được nhưng ném UnsupportedOperationException → không pass.
- Không commit.
Reviewed-by: kilo (T2970R)
