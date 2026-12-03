# T3075 — 2 bài học (microservices) vào lessons-microservices.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-microservices.js`
After: T3032

Thêm **2 bài học mới** (track `microservices`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nguồn gap: docs/CONTENT-GAPS.md — chưa có bài nào về stream processing (Kafka Streams).

Nội dung: (1) Windowing theo event-time: tumbling window + grace period — bài tập viết WindowAggregator nhận event (key, timestamp, value) không theo thứ tự, đếm theo cửa sổ 1 phút, bỏ event đến muộn hơn grace, chỉ phát kết quả cuối khi stream-time vượt end + grace (giống suppress untilWindowCloses). (2) Join KStream–KTable: KTable là changelog (upsert, tombstone null = xoá), bài tập enrich đơn hàng bằng bảng khách hàng, xử lý thứ tự cập nhật bảng trước/sau event và tombstone.

Đã có, KHÔNG viết lại: lesson-microservices-010, -011, -023, -024 (Kafka partition/offset/idempotent producer/EOS).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và 12) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã THÊM 2 bài học vào cuối `js/data/lessons-microservices.js` (chèn trước `);` cuối, không sửa mục cũ):
  - `lesson-microservices-039` (order 39, senior, 40') — Windowing theo event-time: tumbling window + grace period + suppress untilWindowCloses. 1 bài tập `WindowAggregator` (process/advanceStreamTime), 5 test deterministic (aggregates / suppresses until grace / drops late / out-of-order within grace / multiple windows) — reference 5/5, starter biên dịch được & không pass.
  - `lesson-microservices-040` (order 40, senior, 40') — Join KStream–KTable: enrich đơn hàng bằng bảng khách hàng (upsert, tombstone, thứ tự trước/sau event). 1 bài tập `OrderEnricher` (applyTable/onOrder/tableSize), 5 test deterministic — reference 5/5, starter biên dịch được & không pass.
  - `related` dùng id câu hỏi có thật: 039 → microservices-114, microservices-115; 040 → microservices-144, microservices-033.
- Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/test-lessons.js lesson-microservices-039` và `-040` đều OK (5/5). Số bài microservices 38 → 40.
- `node scripts/validate.js` KHÔNG in "OK" vì có lỗi ~~~flow~~~ SẴN CÓ ở các file KHÁC (lessons-testing-024, lessons-devops-010/026, lessons-autotest-001..005) — không thuộc quyền sở hữu của task này (AGENTS.md mục 3), không tự sửa. File `lessons-microservices.js` của task KHÔNG có lỗi nào trong báo cáo validate.
- Không commit, không mở trình duyệt, không kill tiến trình, không npm install.
Reviewed-by: kilo (T3075R)
