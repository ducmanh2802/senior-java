# T2940 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T2913

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh: walk me through a production incident you led, explain eventual consistency to a product manager, how do you estimate a feature with unclear requirements, describe a time you pushed back on a deadline — đáp án có bản trả lời mẫu tiếng Anh tự nhiên và từ vựng nên dùng.

> Vòng 5 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Mỗi câu theo AGENTS.md mục 4 và 6: `**Tóm tắt:**` → cơ chế bên trong từng bước và VÌ SAO → code Java ngắn (≤ 30 dòng) có comment hoặc ~~~seq cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`; `follow` 2–3 câu. Level: chủ yếu senior, 1 câu lead. Câu hỏi topic english có `lang: 'en'`.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 4 câu hỏi (id nối tiếp english-274), chọn góc CHƯA có ở các vòng trước:
- english-275 (senior): production incident do **retry storm / cascading failure** — một dependency chậm bị retry khuếch đại làm sập cả service khỏe; xử lý 2 pha (giảm thiệt hại: tắt retry + circuit breaker; sửa gốc: backoff + jitter + retry budget + bulkhead). Có code Java retry có jitter, bảng trade-off, ví dụ số liệu (0,2%→35% lỗi, phục hồi 4 phút).
- english-276 (senior): giải thích **eventual consistency cho PM** bằng ví dụ chuyển tiền liên ngân hàng (available vs posted balance, cửa sổ settle tới 30 phút) — khác ví dụ inventory (264) và rules cache (020). Có ~~~seq luồng 3 bên, cơ chế đối soát + compensation, ví dụ 180 triệu thiệt hại.
- english-277 (senior): **ước lượng feature khi chính business chưa chốt** (uncertainty ở requirement, không phải kỹ thuật) — discovery time-box + tracer bullet + PERT 3 điểm + checkpoint; khác 249 (migration) và 265 (export Excel). Có code Java PERT.
- english-278 (lead): **push back deadline vì rủi ro reliability** (flash sale trước Black Friday, không kịp load test; năm trước sập 40 phút) — nêu rủi ro bằng dữ liệu + 3 phương án + trao quyết định cho PO; khác 266 (security/SQLi) và 250. Có ~~~seq và bảng trade-off.

Kiểm tra file sở hữu:
- `node --check js/data/q-english.js` → OK.
- `node scripts/qtool.js list` → english-275..278 hiện diện, follow=3, độ dài 4374–5784 ký tự, level 3 senior + 1 lead, lang 'en'.
- `node scripts/validate.js` → KHÔNG báo lỗi nào cho q-english.js (4 câu mới hợp schema/markup).

BLOCKER NGOÀI TASK (không thuộc quyền sở hữu, luật 3 AGENTS.md — KHÔNG tự sửa):
- `node scripts/build-light-index.js` crash vì `js/data/q-frontend.js` lỗi cú pháp "Unexpected token 'if'" (~dòng 4350) — file đang có thay đổi +1689 dòng chưa commit của task khác (interrupted run).
- `node scripts/validate.js` còn LỖI từ: q-frontend.js (cú pháp), lessons-concurrency.js (lesson-concurrency-035/036 body < 2500 ký tự), và index-light.js bị "cũ" (hệ quả build-light-index không chạy được).
- Đề xuất integrator: sau khi các task sở hữu q-frontend.js và lessons-concurrency.js hoàn tất, chạy lại `node scripts/build-light-index.js` rồi `node scripts/validate.js` để đạt OK; index-light.js sẽ tự sinh lại.
Reviewed-by: kilo (T2940R)
