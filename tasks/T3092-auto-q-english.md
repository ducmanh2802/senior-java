# T3092 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T3002

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh vòng technical: explain how a HashMap works, describe your current system architecture in 2 minutes, what would you do if a deployment breaks production, tell me about a time you improved performance — có bản trả lời mẫu tiếng Anh tự nhiên, từ vựng và lỗi người Việt hay mắc.

> Vòng 6 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 4 câu (id nối tiếp 287–290), mỗi câu chọn góc CHƯA có so với các vòng trước:
- english-287 (senior): HashMap tốn heap — boxing, object Node 32 byte, mảng bucket, resize; giảm bằng capacity đúng + FastUtil/open addressing. Góc "bộ nhớ" chưa có (các câu cũ nói về collision/thread/mutable key).
- english-288 (senior): mô tả kiến trúc 2 phút cho NGƯỜI MỚI ngày đầu (bản đồ hành động "sửa X vào đâu", chạy local, deploy, cảnh báo) — khác góc non-technical/peer đã có.
- english-289 (lead): deployment làm hỏng production KHI migration KHÔNG rollback được — expand/contract, fix-forward, giữ schema. Góc "irreversible migration" chưa có.
- english-290 (senior): cải thiện p99/p999 (tail latency) chứ không phải trung bình — histogram, noisy neighbor, lock contention. Góc "tail latency" chưa có.

Nội dung: tiếng Việt có dấu đầy đủ, sample answer tiếng Anh 150–220 từ, code ≤ 30 dòng, bảng trade-off, pitfall, Ví dụ đời thực có số liệu, Senior tip; follow 2–3 câu; lang: 'en'. Không backtick, không ${.

Nghiệm thu: `node --check js/data/q-english.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` — file q-english.js KHÔNG có lỗi (english 289 câu hỏi). Validate còn 2 lỗi NGOÀI file sở hữu: `q-concurrency-jvm.js` (concurrency-109.refs url; concurrency-110.a inline code lồng { }) — thuộc task khác, KHÔNG sửa theo luật 3. Không commit.
Reviewed-by: kilo (T3092R)
