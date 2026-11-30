# T2988R — Fact-check nội dung mới của T2988

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2988 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu mới của T2988 (kotlin-054, kotlin-055, kotlin-056). Sửa 1 lỗi kỹ thuật:

- **kotlin-054** (boxed primitive / platform type): câu "Pitfall production" ghi "{{Integer}} so sánh bằng {{==}} so sánh **tham chiếu**" là SAI với Kotlin. Trong Kotlin {{==}} là so **giá trị** (gọi {{equals}}), chỉ {{===}} mới so tham chiếu; cạm bẫy so-tham-chiếu-bằng-{{==}} là của **Java** (phụ thuộc cache -128..127). Đã sửa lại đúng. Kèm theo, câu follow "So sánh {{Integer}} bằng {{==}} trong Kotlin có gì sai?" có tiền đề sai → đổi thành "...bằng {{===}}...".
- **kotlin-055** (spring.threads.virtual.enabled): không có lỗi. Phạm vi executor (application task executor, @Async, Tomcat request), việc KHÔNG đụng HikariCP / executor tự tạo / parallelStream / Kafka listener, pinning với synchronized (JDK 21–23), metric HikariCP active/pending, JFR jdk.VirtualThreadPinned đều đúng. Phần @Scheduled được nêu là "với executor riêng" (không tự chuyển) — chính xác.
- **kotlin-056** (data class làm JPA entity): không có lỗi. Lifecycle/auditing chỉ chạy trên entity managed, {{copy()}} tạo bản detached, {{save}} gọi {{merge}} trả instance khác, trường audit {{val}} không ghi được, cần {{var}}/{{lateinit var}} + {{@EnableJpaAuditing}} + {{@EntityListeners}} — đều đúng.

Nghiệm thu:
- `node --check js/data/q-kotlin.js` → OK.
- `node scripts/validate.js q-kotlin.js` → không có lỗi schema nào cho q-kotlin.js.
- KHÔNG đạt `node scripts/validate.js` (toàn bộ) → OK vì lý do NGOÀI phạm vi task, không phải file của tôi:
  1. `js/data/q-java.js` đang bị lỗi cú pháp dòng 15133 trong working tree (bản ở HEAD hợp lệ) — do WIP chưa commit của agent khác; cũng chính lỗi này làm `node scripts/build-light-index.js` không chạy được.
  2. `js/data/index-light.js` cũ so với dữ liệu (integrator sở hữu; không rebuild được vì q-java.js hỏng).
  Theo AGENTS.md mục 2.3, tôi KHÔNG sửa file ngoài phạm vi (q-java.js, index-light.js). Đề xuất: agent sở hữu q-java.js sửa lỗi cú pháp rồi integrator chạy lại `node scripts/build-light-index.js` để validate toàn bộ OK.
