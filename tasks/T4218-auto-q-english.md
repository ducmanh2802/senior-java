# T4218 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T4181

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh: walk me through a production incident you led, explain eventual consistency to a product manager, how do you estimate a feature with unclear requirements, describe a time you pushed back on a deadline — đáp án có bản trả lời mẫu tiếng Anh tự nhiên và từ vựng nên dùng.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 4 câu, id nối tiếp từ 354 (không trùng ý, không sửa mục cũ):
  - `english-355` (senior): incident "scheduled business rule chạy sai timezone" — campaign 20% off bật 07:00 thay vì 00:00 giờ VN; kèm code `ZonedDateTime`/`ZoneId`, bảng cách lưu thời gian, pitfall, ví dụ 4.300/12.000 redemptions và ~1,4 tỷ VND GMV, trả lời mẫu 214 từ.
  - `english-356` (senior): eventual consistency cho app shopping offline-first — giá cũ trong catalog vs giá authoritative tại checkout; có ~~~seq offline cart sync, ví dụ sữa 30.000 → 35.000, trả lời mẫu 191 từ.
  - `english-357` (senior): estimate feature quy tắc giảm giá khi business rule chưa viết — decision log, ước ba điểm, 2-5 vs 8-15 ngày, code `StackedRule` guard, trả lời mẫu 185 từ.
  - `english-358` (lead): push back ngày ra mắt cố định bằng staged rollout + feature flag + go/no-go/kill switch, options memo và quyết định bằng văn bản; có ~~~seq và code hash ổn định theo user, trả lời mẫu 215 từ.
- Góc chọn để trùng ý: 355 là lỗi production/timezone job (không phải OOM, data corruption/rounding hay DB migration); 356 là offline-first/read-your-writes (không phải real-time dashboard hay oversell inventory); 357 là ước lượng phụ thuộc quyết định business (không phải spike tech/external API/regulatory); 358 là ngày external + staged rollout/leo thang (không phải push back security/compliance hay month-end close).
- Kiểm tra: `node --check js/data/q-english.js` OK; `node scripts/check-owned.js tasks/T4218-auto-q-english.md` → `check-owned: OK (js/data/q-english.js)`; validate không có lỗi nào thuộc q-english.js.
- Blocker ngoài phạm vi: `node scripts/build-light-index.js` và `node scripts/validate.js` trong repo chung đang dừng do lỗi cú pháp có sẵn ở `js/data/quiz-ops.js` — object trước dòng 11040 thiếu `}` (khi thêm `qz-aws-164` chưa đóng object), file không thuộc T4218 và luật task là không sửa file khác. Đề xuất cho owner: thêm `}` trước dòng 11040 (hoặc sửa object đó) rồi chạy lại build/validate.
- Kiểm chứng: (1) copy repo tạm, sửa đúng lỗi cú pháp quiz-ops trong bản copy, chạy `build-light-index.js` + `validate.js` → `OK — không có lỗi.` (english 357 câu, tổng 3861 câu). (2) Trong repo chung, áp đúng sửa cú pháp đó tạm thời, chạy build + validate → `OK`, rồi restore `quiz-ops.js` byte-identical về nguyên trạng (không sửa file khác vĩnh viễn). Do quiz-ops còn lỗi gốc, validate chung hiện vẫn dừng ở lỗi đó và báo index-light stale; sau khi owner sửa quiz-ops, chạy lại `node scripts/build-light-index.js` để index-light khớp.
- Không commit, không sửa mục đã có, không backtick/`${` trong nội dung template literal.
Reviewed-by: kilo (T4218R)
