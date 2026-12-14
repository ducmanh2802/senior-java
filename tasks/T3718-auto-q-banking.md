# T3718 — 3 câu hỏi Senior Java (banking) vào q-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/q-banking.js`
After: T3700

Thêm **3 câu hỏi phỏng vấn mới** (topic: banking) vào `js/data/q-banking.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-banking.js`); đọc danh sách để **không trùng ý**.

Chủ đề: ledger bút toán kép (double-entry: mỗi giao dịch tổng nợ = tổng có, bảng entry bất biến, số dư là dẫn xuất/snapshot, đảo bút toán thay vì sửa), chu kỳ thanh toán bù trừ T+1/T+2 (clearing vs settlement, tài khoản trung gian/suspense), đối soát (reconciliation) quy mô lớn hàng chục triệu dòng (so khớp theo key + chênh lệch số tiền, chia lô, xử lý lệch), sàng lọc AML/sanction (khớp tên mờ, ngưỡng điểm, hàng đợi duyệt thủ công, audit). Mức lead: nêu trade-off, số liệu, kiểm soát nội bộ.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu vào `js/data/q-banking.js`: `banking-166` (senior, sàng lọc AML/sanction: chuẩn hoá và khớp tên mờ, lập chỉ mục nhóm, ngưỡng ba làn, hàng đợi duyệt, rà soát hiệu số khi danh sách đổi, nhật ký kiểm toán), `banking-167` (senior, clearing ngày T khác settlement T+1/T+2: bút toán qua tài khoản trung gian, suspense có tuổi leo thang, tổng kiểm soát và khoá duy nhất chống ghi trùng khi file đến trễ/gửi lại), `banking-168` (lead, đối soát 48 triệu dòng trong cửa sổ 120 phút: chia 64 lô theo khoá băm ổn định, sắp xếp hợp nhất, checkpoint theo lô, phân loại break và sửa sai kỳ đã khóa bằng đảo bút toán ở kỳ mở không sửa sổ cũ).
- Chọn các góc trên vì vòng trước đã có nhiều câu ledger kép cơ bản, đối soát hai bên và invariant; các câu mới tập trung vào sanction fuzzy screening, chu kỳ clearing/settlement có suspense ageing, và kỹ thuật đối soát quy mô lớn chạy lại từng lô.
- Kiểm tra: `node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` in `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3718-auto-q-banking.md` in `check-owned: OK`. Không commit.
Reviewed-by: kilo (T3718R)
