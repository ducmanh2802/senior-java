# T4625 — 3 câu hỏi Senior Java (testing) vào q-soft.js

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`
After: T4594

Thêm **3 câu hỏi phỏng vấn mới** (topic: testing) vào `js/data/q-soft.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-soft.js`); đọc danh sách để **không trùng ý**.

Chủ đề: chiến lược test cho hệ thống chuyển tiền (unit, integration, contract, E2E: tỉ lệ và thứ tự), test idempotency và retry với WireMock giả lỗi, mutation testing (PIT) có đáng chạy không và đọc kết quả thế nào.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
- Thêm 3 câu hỏi mới vào js/data/q-soft.js (topic: testing): testing-104 (senior), testing-105 (senior), testing-106 (lead). Id nối tiếp testing-103 (id lớn nhất của topic trước đó).
- Góc viết tránh trùng testing-066/067/068 (vòng trước đã viết cùng chủ đề):
  - testing-104: gán từng bước tiền (tạo đơn PENDING → kiểm tra số dư và trừ tiền → gửi sự kiện → cập nhật trạng thái) vào loại test, tỉ lệ ~70/20/5/5 và thứ tự chạy unit → integration → contract → E2E; tình huống production "trừ tiền thành công nhưng gửi sự kiện Kafka thất bại ⇒ đơn treo PENDING".
  - testing-105: retry/idempotency bằng WireMock, phân loại retry theo mã trạng thái (chỉ retry 5xx/429/timeout, fail-fast 4xx), WireMock verify số lần gọi; tình huống "cổng trả 504, sinh idempotency key mới mỗi lần retry ⇒ giao dịch trùng".
  - testing-106 (lead): đọc báo cáo PIT (mutation score, survived/equivalent mutant), quyết định pipeline (mutationThreshold 80% cho module critical trong nightly, không chạy mỗi PR); tình huống "nhánh gửi Kafka thất bại không được test ⇒ đơn treo PENDING".
- node --check js/data/q-soft.js: OK. node scripts/check-owned.js tasks/T4625-auto-q-testing.md: OK.
- node scripts/validate.js: không báo lỗi nào về q-soft.js (không backtick, không ${, id/topic/level/markup OK). Lỗi "index-light.js: đã cũ" không thể khắc phục trong task này: build-light-index.js nạp q-java.js đầu tiên (theo manifest) và q-java.js đang bị lỗi cú pháp đã có sẵn (file của integrator, không thuộc task này) ⇒ builder dừng trước khi đọc q-soft.js ⇒ không thể sinh lại index-light.js. Khuyên integrator sửa q-java.js rồi chạy node scripts/build-light-index.js trước khi merge.
- Không git commit (luật AGENTS.md).Reviewed-by: kilo (T4625R)
