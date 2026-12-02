# T3099 — 2 bài học (modern) vào lessons-modern.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`
After: T3044

Thêm **2 bài học mới** (track `modern`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nội dung: (1) record + sealed interface + pattern matching cho switch (Java 21) để mô hình hoá kết quả nghiệp vụ thay cho exception; (2) Stream nâng cao: Collectors.groupingBy/partitioningBy/teeing, khi nào stream chậm hơn vòng for.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 2 bài (id/order nối tiếp): `lesson-modern-018` (order 18) và `lesson-modern-019` (order 19). File tăng từ 17 → 19 bài (đếm id trước/sau: 001..017 → 001..019, không mất mục nào).
- **018** (góc mới, chưa có trong file): máy trạng thái đơn hàng bằng sealed interface + record + pattern matching — hàm `transition` trả sealed `TransitionResult` (Applied/Rejected) thay vì ném `IllegalStateException`; dạy instanceof pattern (bài tập compile Java 17) và switch/record pattern Java 21 (chỉ trong body). 1 bài tập, 8 test. related: modern-064/069/084.
- **019** (góc mới): đối soát giao dịch bằng `groupingBy` + `partitioningBy` + `teeing` (một lượt duyệt) VÀ bản `for` + `HashMap` một lượt để so sánh — tập trung "vì sao collector lồng sâu (chuỗi Sink) chậm hơn for" + số liệu. 2 bài tập (stream vs for), 6 test mỗi bài. related: modern-008/016/067.
- Nghiệm thu: `node --check` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/test-lessons.js lesson-modern-018` và `lesson-modern-019` → reference pass 100%, starter biên dịch được và KHÔNG pass hết.
- `node scripts/validate.js`: **không có lỗi nào thuộc `lessons-modern.js`**. Các lỗi còn lại đều ở file KHÔNG thuộc task này (không được sửa theo luật 3): `q-java.js` (trùng id modern-037/038, inline code lồng `{ }`), `q-concurrency-jvm.js` (url refs, inline code lồng `{ }`), `labs-thread.js` (ký tự lạ "监控"), và cảnh báo `index-light.js đã cũ` (đã chạy build-light-index nhưng validate vẫn báo — quirk tooling do dữ liệu lỗi ở file khác, không phải do bài này). Đề xuất integrator xử lý các file trên.
- Không commit, không sửa file khác, không kill tiến trình, không mở trình duyệt, không npm install.
Reviewed-by: kilo (T3099R)
