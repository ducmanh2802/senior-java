# T3738 — 4 câu hỏi Senior Java (english) vào q-english.js

Status: DONE
Agent: kilo
Owns: `js/data/q-english.js`
After: T3704

Thêm **4 câu hỏi phỏng vấn mới** (topic: english) vào `js/data/q-english.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-english.js`); đọc danh sách để **không trùng ý**.

Chủ đề: phỏng vấn tiếng Anh: walk me through a production incident you led, explain eventual consistency to a product manager, how do you estimate a feature with unclear requirements, describe a time you pushed back on a deadline — đáp án có bản trả lời mẫu tiếng Anh tự nhiên và từ vựng nên dùng.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 4 câu (english-319 đến english-322) vào `js/data/q-english.js` bằng `qtool append`, chỉ thêm mới, không sửa câu cũ:
  - english-319 (senior): incident you led với detection gap 45 phút — cache giá không giới hạn gây OOM khi flash sale, mitigation bằng config + restart theo đợt, alert heap-sau-GC.
  - english-320 (senior): giải thích eventual consistency cho PM qua flash-sale inventory — giữ chỗ bằng UPDATE nguyên tử ở bản chính (strong), màn hình kho/tìm kiếm lag 5-30 giây (eventual); có ~~~seq.
  - english-321 (senior): estimate feature với unclear requirements qua tính năng export báo cáo — discovery spike 2 ngày, ước lượng khoảng 7-9 ngày kèm assumptions log, cắt MVP CSV cho admin.
  - english-322 (lead): pushed back deadline đối soát thanh toán trước đóng sổ — ba phương án kèm rủi ro/chi phí, chọn tự động khớp chính xác + hàng xử lý tay, decision log có chữ ký tài chính.
- Góc chọn khác các vòng trước đã có trong file (english-240/248/276/292/296/304 về consistency, 241/249/277/293/297/305 về estimate, 242/250/266/278/294/298/306 về push back deadline): tập trung tình huống flash-sale oversell, export spike và đối soát đóng sổ, không viết lại các chủ đề đã bão hoà.
- Kiểm tra: `node --check js/data/q-english.js` pass; `node scripts/qtool.js check js/data/q-english.js english-319..322` báo OK cho file của task (2 lỗi thuộc q-aws.js của agent khác trong worktree chung, không thuộc file này); đã chạy `node scripts/build-light-index.js`. `node scripts/validate.js` toàn cục đang báo lỗi ký tự lạ "跨" ở q-aws.js dòng 9644 (aws-135) — file không do task này sở hữu/sửa, cần agent sở hữu q-aws sửa.
Reviewed-by: kilo (T3738R)
