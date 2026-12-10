# T3440 — 3 câu hỏi Senior Java (microservices) vào q-microservices.js

Status: DONE
Agent: kilo
Owns: `js/data/q-microservices.js`
After: T3407

Thêm **3 câu hỏi phỏng vấn mới** (topic: microservices) vào `js/data/q-microservices.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-microservices.js`); đọc danh sách để **không trùng ý**.

Chủ đề: API gateway vs BFF cho app mobile + web của ngân hàng, service mesh (Istio) có đáng với 15 service không, distributed tracing với OpenTelemetry + Micrometer Tracing trên Spring Boot 3: propagate trace qua Kafka.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 3 câu vào `js/data/q-microservices.js` (id nối tiếp 153 → 154–156; tổng topic microservices 153 → 156 câu, không sửa/mất mục cũ):
  - `microservices-154` (senior): API Gateway + BFF-mobile làm **version adapter** cho app cũ 2 năm không ép nâng cấp — gateway route theo header `X-App-Version`, BFF dịch enum mới (IN_REVIEW) xuống nhãn cũ, cắt field nội bộ nhạy cảm, contract test với fixture app cũ. Góc chưa có: các câu trước (126/132/151) tập trung timeout budget/fallback/collapsing; câu này tập trung dịch phiên bản + lộ field nội bộ.
  - `microservices-155` (lead): **sự cố production** bật Istio mTLS STRICT toàn cụm → payment 503 hàng loạt; xử lý bằng hạ PeerAuthentication về PERMISSIVE (quay lui cấu hình 1 dòng), kiểm kê caller chưa inject sidecar + workload ngoài mesh, lộ trình bật STRICT theo namespace; so sánh sidecar vs ambient (ztunnel + waypoint) cho 15 service. Góc chưa có: các câu trước (136/152/139/142) là đánh giá trước khi cài/quyết định; câu này là incident + rollback + ambient.
  - `microservices-156` (senior): tracing OpenTelemetry/Micrometer trong Spring Boot 3 qua HTTP + Kafka khi **sampling 100% làm chi phí tăng gấp bốn, exporter OTLP nghẽn, audit thấy số tài khoản trong attribute, batch consumer phình span** — sửa bằng head sampling thấp nhất quán theo traceId + tail sampling ở collector giữ trace lỗi, cấm gắn dữ liệu nhạy cảm + bộ lọc ở collector, batch consumer dùng 1 span cha + span link, context propagation qua thread pool. Góc chưa có: các câu trước (128/143/153) tập trung cơ chế lan truyền/sampling nhất quán/orphan span; câu này tập trung chi phí, PII và span cho batch.
  - Không viết về các chủ đề cấm (circuit breaker, idempotency key, semaphore, structured concurrency, Redis lock, token bucket, cache stampede).
- Kiểm tra: `node --check js/data/q-microservices.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo còn lại là của file người khác: đáp án ngắn ở q-java/q-banking, related/search index cũ). Lưu ý: trong lúc chạy có lúc validate lỗi do file của agent khác đang sửa dở (`q-aws.js`, `quiz-ops.js`) — đã tự hết khi agent đó sửa xong, không đụng vào. Không commit.
Reviewed-by: kilo (T3440R)
