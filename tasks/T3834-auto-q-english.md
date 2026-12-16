# T3834 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T3792

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh: walk me through a production incident you led, explain eventual consistency to a product manager, how do you estimate a feature with unclear requirements, describe a time you pushed back on a deadline — đáp án có bản trả lời mẫu tiếng Anh tự nhiên và từ vựng nên dùng.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead. Câu hỏi topic english có `lang: 'en'`.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 4 câu hỏi mới vào `js/data/q-english.js` (chèn trước dòng `);` cuối file, không sửa mục cũ):
- english-327 (senior): customer-facing incident postmortem (thông báo sự cố gửi khách hàng: cấu trúc, mẫu thư, điều cần tránh).
- english-328 (senior): đẩy lùi yêu cầu PM ghi số thẻ/CVV đầy đủ vào log (PCI DSS, masking, giải pháp thay thế).
- english-329 (senior): thương lượng nợ kỹ thuật với PM trước khi ship tính năng trên module fragile (dịch debt thành rủi ro kinh doanh, hai lựa chọn kèm ngày tháng).
- english-330 (lead): ghi nhớ bàn giao trực (on-call handoff runbook: sự cố mở, cảnh báo rung, giải pháp tạm thời, sở hữu dịch vụ, trạng thái triển khai, danh sách leo thang).

4 câu là 3 senior + 1 lead, đầy đủ `lang: 'en'`, tuân thủ AGENTS.md mục 4–6 (`**Tóm tắt:**` → cơ chế/Vì sao → code/~~~ → bảng trade-off → pitfall → ví dụ đời thực có số liệu → trả lời mẫu tiếng Anh → useful phrases/lỗi người Việt → Senior tip; `follow` 2–3 câu). Đã chọn góc chưa trùng các câu giao trước (incident led, eventual consistency-PM, estimate unclear requirements, push-back deadline đã có ở english-006/076/080, 276-278, 277, 305-306, 322).

Xác thực:
- `node --check js/data/q-english.js` → SYNTAX OK.
- `node scripts/check-owned.js tasks/T3834-auto-q-english.md` → check-owned: OK.
- `node scripts/build-light-index.js` và `node scripts/validate.js` **KHÔNG chạy được hoàn toàn**: bị lỗi trước do `js/data/q-security.js` có ký tự backtick thô trong template literal (dòng `ClusterSecretStore`, `ExternalSecret`…), lỗi này tồn tại ở HEAD và thuộc nhiệm vụ T3832-auto-q-security (không phải file của tác vụ này, AGENTS.md mục 3 cấm sửa file khác). Do đó `index-light.js` bị coi "đã cũ" và validate in cảnh báo về security-*, không liên quan đến 4 câu english mới (không có cảnh báo nào về english-327…330). Cần chủ sở hữu T3832 sửa q-security.js rồi chạy build-light-index.js + validate.js lại.

Không commit (theo quy ước).
Reviewed-by: kilo (T3834R)
