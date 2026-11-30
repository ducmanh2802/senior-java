# T2986 — 4 câu hỏi Senior Java (banking) vào q-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/q-banking.js`
After: T2969

Thêm **4 câu hỏi phỏng vấn mới** (topic: banking) vào `js/data/q-banking.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-banking.js`); đọc danh sách để **không trùng ý**.

Chủ đề: đối soát (reconciliation) giao dịch với NAPAS/ngân hàng đối tác cuối ngày, xử lý giao dịch treo (pending) quá timeout, hạn mức giao dịch theo ngày chính xác khi nhiều request song song, sổ cái kép (double-entry ledger) và cách đảm bảo tổng nợ = tổng có.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 4 câu hỏi topic banking vào js/data/q-banking.js, chèn trước dòng `);` cuối file, id tiếp theo sau banking-126:
- banking-127 (senior): Đối soát phân cấp — đối soát nội bộ (core vs GL/sub-ledger) trước, rồi đối soát đối tác (NAPAS) sau; ref_id duy nhất xuyên suốt; ~~~seq 4 actor; bảng trade-off thứ tự; ví dụ 200.000 gd/ngày, 150 break.
- banking-128 (senior): Giao dịch nội bộ PENDING quá timeout — máy trạng thái INIT→SENT→PENDING→SUCCESS/FAILED/MANUAL/REVERSED, idempotency key, job quét PENDING >1h; ~~~seq 4 actor; ví dụ 3.000 gd timeout, 0 trừ hai lần.
- banking-129 (senior): Hạn mức nhiều loại lồng nhau (tổng ngày + kênh + thụ hướng mới) — check-and-reserve nguyên tử trong 1 transaction, reset business_date, giải phóng reserved; code Java reserve(); ví dụ 8.000 TPS, 0 vượt hạn.
- banking-130 (lead): Job kiểm tra bất invariant tổng Nợ = tổng Có mỗi ngày nghiệp vụ sau EOD; không chuyển ngày nếu net ≠ 0; bút toán điều chỉnh append-only + maker-checker; chỉ số số ngày lệch; ví dụ lệch 120 triệu.

Mỗi câu: **Tóm tắt**, cơ chế từng bước/Vì sao, code Java ≤30 dòng hoặc ~~~seq, bảng trade-off, pitfall production, ### Ví dụ đời thực (số liệu), ### Trả lời mẫu (150–220 từ), > Senior tip, follow 2–3 câu, tags. Tiếng Việt có dấu đầy đủ. Không backtick, không ${ trong template literal.

Xác nhận:
- node --check js/data/q-banking.js: OK (SYNTAX_OK).
- q-banking.js không tạo lỗi validate (không có banking-127/128/129/130 trong lỗi).
- node scripts/build-light-index.js: KHÔNG CHẠY ĐƯỢC — ném SyntaxError tại q-spring-data.js:21548 (backtick trong template literal). q-spring-data.js là file của task khác (420 dòng đã sửa trong working tree), quy tắc 3 AGENTS.md tuyệt đối không sửa file của người khác, nên không được touche.
- node scripts/validate.js: q-banking.js sạch, nhưng validate.js không in "OK — không có lỗi" do lỗi SẴN CÓ trong các file không sở hữu: q-spring-data.js (cú pháp), lessons-sql.js/projects.js/path.js (tham chiếu câu hỏi không tồn tại), index-light.js cũ (chưa sinh lại vì build-light-index bị chặn ở q-spring-data.js).
- Cần làm tiếp (không phải quyền/cách của task này): sửa q-spring-data.js (task chủ sở hữu), rồi chạy lại node scripts/build-light-index.js và node scripts/validate.js để có OK.
Reviewed-by: kilo (T2986R)
