# T4195 — 3 câu hỏi Senior Java (microservices) vào q-microservices.js

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`
After: T4142

Thêm **3 câu hỏi phỏng vấn mới** (topic: microservices) vào `js/data/q-microservices.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-microservices.js`); đọc danh sách để **không trùng ý**.

Chủ đề: Kafka transaction và exactly-once: phạm vi thật của EOS (idempotent producer + transactions + isolation.level=read_committed chỉ bảo đảm trong Kafka read-process-write; KHÔNG bao trùm DB/HTTP bên ngoài), transactional.id và zombie fencing, chuyển tiếp offset trong transaction (sendOffsetsToTransaction), khi nào vẫn cần outbox + consumer idempotent, chi phí latency/throughput, KafkaTransactionManager với @Transactional DB. Ghi rõ phiên bản Kafka/Spring Kafka.

> Vòng 12 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Đã thêm 3 câu: `microservices-182` (senior, 7822 ký tự), `microservices-183` (lead, 6929), `microservices-184` (senior, 6967) — trước dòng `);` cuối file. Mỗi câu RST sạch, follow=3, có ~~~java.
- Góc đã chọn (không trùng các câu 166-181 và 9509/4653/2883/12360 — các ý giao trong task đã có): 182 = consume nhiều topic trong cùng group, commit offset A+B + ghi C bằng sendOffsetsToTransaction, co-partitioning, rebalance/group.metadata; 183 = Kafka Connect exactly-once source/sink, offset lưu connect-offsets/__consumer_offsets, sink idempotent; 184 = transaction ghi nhiều partition output: all-or-nothing, KHÔNG có thứ tự giữa partition, commit fan-out khi partition chậm, tách transaction nhỏ.
- Level: 2 senior + 1 lead (theo "chủ yếu senior, 1 lead"). Đã ghi phiên bản (Kafka 3.x, Spring Kafka 3.x/Spring Boot 3.x; sendOffsetsToTransaction từ 0.11/KIP-98; transaction.max.timeout.ms 900s).
- Không viết về các chủ đề bão hoà (circuit breaker, idempotency key cơ bản, Semaphore, structured concurrency, Redis lock, token bucket, cache stampede, keyset/OFFSET pagination, virtual threads cơ bản, 4 golden signals).
- validate.js: `q-microservices.js` KHÔNG có lỗi (check-owned: OK). exit 1 còn lại là lỗi PRE-EXISTING trong `js/data/lessons-jvm.js` (lesson-jvm-051/052: brace {{ }} lồng nhau) + related-index/search-index cũ — file của agent khác, không sở hữu, không sửa theo AGENTS.md §3. Chạy `node scripts/validate.js` sẽ báo đúng lỗi đó, không phải lỗi của task này.
- Không commit, không branch, không sửa file khác.
Reviewed-by: kilo (T4195R)
