# T3426 — 2 bài học (design) vào lessons-design.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-design.js`
After: T3106

Thêm **2 bài học mới** (track `design`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) Strategy + Factory thay cho chuỗi if/else theo loại sản phẩm (phí giao dịch theo kênh); (2) Outbox pattern — bài tập mô phỏng ghi đơn hàng + outbox trong cùng "transaction" giả và relay gửi event đúng 1 lần theo id.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài vào `js/data/lessons-design.js` (id nối tiếp sau lesson-design-022): **lesson-design-023** (order 23, senior) và **lesson-design-024** (order 24, senior). Đếm trước/sau: 21 bài qua helper `lesson(...)` còn nguyên, cộng 2 bài mới dạng object tường minh (để gắn thêm `related` vốn không có trong chữ ký helper của file; không sửa helper hay bài cũ).
- Góc chọn để tránh trùng các bài đã có quá nhiều trong file (009/010 Strategy+Factory và Outbox cơ bản, 011 composite pricing, 012 ordering/cleanup/CDC, 013 notification, 015 payment, 016 priority relay, 019 biến thể phí + toggle, 020 inbox/effectively-once):
  - **023 — Registry semantics**: đăng ký trùng bị từ chối ngay lúc khởi động (fail-fast), chính sách kênh lạ fail-fast cho đường tiền vs mặc định kèm bộ đếm cảnh báo, chuẩn hoá tên kênh chữ hoa, snapshot bất biến gán nguyên tử trên trường volatile để reload phí nóng; bài tập tự thêm kênh QR trong test để kiểm chứng Open/Closed.
  - **024 — Crash-point của relay**: ma trận ba điểm chết (trước gửi / sau gửi trước đánh dấu / sau đánh dấu) với hai thứ tự gửi-đánh dấu, vì sao gửi-trước-đánh-dấu-sau (trùng sửa bằng dedup, mất không lần ra), poison event và tắc nghẽn đầu hàng đợi, ngân sách retry + cách ly DLQ đi tiếp event sau, rủi ro thứ tự khi cách ly một mắt xích của aggregate. Bài tập tiêm SimulatedCrash sau khi giao hàng và poison đứng đầu hàng, tất cả deterministic (không thread, không đồng hồ).
- Mỗi bài: goals 3, body 9443 / 7863 ký tự kết bằng mục "Liên hệ phỏng vấn" + Senior tip, 1 bài tập Java thuần (JDK chuẩn, Java 17, chỉ class public Main ở test), 11–12 test case, 4 câu check, related là id có thật (023: architecture-003, architecture-002; 024: design-005).
- Kiểm chứng đã chạy: `node --check js/data/lessons-design.js` OK; `node scripts/test-lessons.js` → "Lesson exercises OK: 605/605" (reference pass hết, starter biên dịch được và không pass hết); `node scripts/build-light-index.js` đã chạy (sinh lại index-light.js).
- `node scripts/validate.js`: **không có lỗi nào thuộc 2 bài mới** (không báo lesson-design-023/024). Validate hiện còn 2 LỖI ở `labs-gc.js` (trùng id lab-gc-024, lab-gc-025) — thuộc thay đổi chưa commit của agent khác trong worktree chung (file này không thuộc quyền sở hữu của task, đã xác nhận bằng `git diff HEAD -- js/data/labs-gc.js` và đếm id trùng ở bản worktree so với HEAD), nên không tự sửa. Khi agent sở hữu labs-gc sửa trùng id, validate sẽ về OK hoàn toàn.
Reviewed-by: kilo (T3426R)
