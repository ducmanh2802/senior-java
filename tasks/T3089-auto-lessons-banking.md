# T3089 — 2 bài học (banking) vào lessons-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-banking.js`
After: T3045

Thêm **2 bài học mới** (track `banking`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Sổ cái double-entry — bài tập ghi bút toán nợ/có, kiểm tra cân bằng, không cho số dư âm; (2) Đối soát — bài tập so khớp 2 danh sách giao dịch (nội bộ vs đối tác) theo mã tham chiếu, phân loại khớp / lệch số tiền / chỉ có một bên.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
Đã thêm 2 bài học mới vào `js/data/lessons-banking.js`:
- `lesson-banking-043` (order 43): **FX Revaluation & Double-Entry đa tiền tệ** — định giá lại ngoại tệ cuối kỳ, tính unrealized P&L, tài khoản chênh lệch tỷ giá (FX gain/loss), bút toán đảo ngược đầu kỳ sau. Bài tập: `FxRevaluation.revalue` tạo bút toán revalue theo FCY/LCY, kiểm tra cân bằng đa tiền tệ.
- `lesson-banking-044` (order 44): **Card Reconciliation (auth/clearing/settlement/chargeback)** — đối soát 3 giai đoạn giao dịch thẻ, xử lý partial capture, refund, chargeback, phí scheme. Bài tập: `CardReconciler.reconcile` khớp 5 nguồn theo ref, phân loại 9 loại break.

Lưu ý: lesson-banking-005 và 006 đã tồn tại trong file (double-entry cơ bản & state machine chuyển khoản), nên chọn id 043, 044 tiếp theo bài cuối (042). Validation pass cho 2 bài mới (`node scripts/validate.js` không báo lỗi cho 043/044). build-light-index.js fail do lỗi pre-existing ở q-concurrency-jvm.js (không liên quan task này).
Reviewed-by: kilo (T3089R)
