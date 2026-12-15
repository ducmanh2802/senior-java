# T3807 — 3 câu hỏi Senior Java (banking) vào q-banking.js

Status: DONE
Agent: kilo
Owns: `js/data/q-banking.js`
After: T3778

Thêm **3 câu hỏi phỏng vấn mới** (topic: banking) vào `js/data/q-banking.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-banking.js`); đọc danh sách để **không trùng ý**.

Chủ đề: ledger bút toán kép (double-entry: mỗi giao dịch tổng nợ = tổng có, bảng entry bất biến, số dư là dẫn xuất/snapshot, đảo bút toán thay vì sửa), chu kỳ thanh toán bù trừ T+1/T+2 (clearing vs settlement, tài khoản trung gian/suspense), đối soát (reconciliation) quy mô lớn hàng chục triệu dòng (so khớp theo key + chênh lệch số tiền, chia lô, xử lý lệch), sàng lọc AML/sanction (khớp tên mờ, ngưỡng điểm, hàng đợi duyệt thủ công, audit). Mức lead: nêu trade-off, số liệu, kiểm soát nội bộ.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 3 câu: banking-169 (senior, đảo một phần và chuỗi sửa), banking-170 (senior, ghép đối soát 1-nhiều/nhiều-1 theo khóa cụm + dung sai), banking-171 (lead, nghẽn thanh khoản khi quyết tiền T+1: chờ/cắt lệnh/unwind và finality). Chọn các góc này vì banking-166/167/168 đã phủ AML screening, clearing/settlement T+1/T+2 cơ bản và đối soát 1-1 quy mô lớn; ba góc trên chưa có trong file (đã grep kiểm chứng unwind/finality/ghép cụm không tồn tại).
- `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.` (còn warning cũ của file khác). `node scripts/check-owned.js tasks/T3807-auto-q-banking.md` → `check-owned: OK`.
- Không commit.
Reviewed-by: kilo (T3807R)
