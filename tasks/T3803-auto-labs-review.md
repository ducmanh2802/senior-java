# T3803 — 2 lab code review (PR) vào labs-review.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-review.js`
After: T3799

Đọc AGENTS.md mục 10 (Debug lab), **đọc kỹ bài mẫu `lab-review-001`** và HẾT các lab trong `js/data/labs-review.js` để không trùng tình huống. id `lab-review-NNN` nối tiếp số lớn nhất. Thêm **2 lab** (category `review`): người học đóng vai Senior review một pull request.

(1) **PR "Consumer Kafka xử lý sự kiện thanh toán"**: enable.auto.commit=true rồi xử lý async nên mất message khi crash, không idempotent khi redeliver, gọi REST đồng bộ trong listener 2s/msg vượt max.poll.interval.ms, catch Exception rồi bỏ qua không DLT, log in cả số thẻ (PII). (2) **PR "API tìm kiếm khách hàng cho back-office"**: SQL nối chuỗi từ tham số sort (SQL injection), N+1 khi map sang DTO, trả entity có passwordHash ra JSON, không phân trang (Pageable) trả 300k dòng, @PreAuthorize thiếu nên nhân viên chi nhánh xem được khách chi nhánh khác.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifacts: 1 file `PR-<số>.md` (lang text: mô tả PR, tác giả, bối cảnh tải/SLA) + 2–3 file code Java/SQL/YAML **đang có lỗi** (lang java/sql/yaml, 40–120 dòng, đánh dấu `// line N` ở các dòng quan trọng để người học trích dẫn). Cài **6–9 vấn đề thật** trộn mức độ: ≥ 2 blocker (sai tiền/dữ liệu, bảo mật, concurrency, transaction), vài major (hiệu năng, resilience), vài minor (validate, đặt tên); code phải biên dịch được về mặt cú pháp, đúng API Spring Boot 3.x / Java 17–21. `answer` có: **Tóm tắt:** / ### Các vấn đề theo mức độ (bảng Mức | Dòng | Vấn đề | Hậu quả) / ### Bản sửa đề xuất (~~~java ≤ 30 dòng) / ### Test cần thêm trước khi approve / ### Cách viết comment review / kết bằng > Senior tip:. rubric 5–7 ý (mỗi blocker 1 ý); hints ≥ 2 tăng dần.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-review.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm đúng 2 lab vào `js/data/labs-review.js` (đếm id trước khi sửa: 13 lab `lab-review-001..013`, sau khi sửa: 15, không mất hay trùng id nào):
  - `lab-review-014` — PR "Consumer Kafka xử lý sự kiện thanh toán": auto-commit + ghi sổ async mất sự kiện khi crash, không khử trùng theo eventId khi redeliver, fraud REST đồng bộ trong listener vượt `max.poll.interval.ms`, catch nuốt lỗi không DLT, log nguyên số thẻ, `newCachedThreadPool` không giới hạn. Artifacts: PR-1042.md + PaymentEventConsumer.java + PaymentLedgerService.java + application-payment-kafka.yaml, mọi dòng quan trọng đều đánh dấu `// line N` / `# line N` khớp số dòng thật trong artifact.
  - `lab-review-015` — PR "API tìm kiếm khách hàng cho back-office": SQL injection qua nối chuỗi tham số sort vào ORDER BY (blacklist `drop`/`;` lách được bằng CASE WHEN), thiếu @PreAuthorize và tin `branchId` từ client nên xem chéo chi nhánh, trả entity có `passwordHash` ra JSON, không phân trang trả 300.000 dòng, N+1 khi điền tên chi nhánh, LIKE không escape `%`/`_`. Artifacts: PR-2210.md + CustomerSearchController.java + CustomerSearchService.java + Customer.java.
- Góc bão hoà: hai ý task giao trùng chủ đề đã bão hoà được viết đúng góc được giao — lab-014 là khử trùng xử lý phía consumer bằng bảng processed_events + unique(event_id) cùng transaction với sổ cái (at-least-once phía Kafka), không phải idempotency key HTTP cơ bản; lab-015 là Pageable đặt trần ở server, không đào sâu keyset/OFFSET.
- Kiểm chứng: `node --check js/data/labs-review.js` pass; đã trích xuất artifact bằng node để đối chiếu mọi chú thích `// line N` với số dòng thật (đã sửa lệch số ở nửa dưới CustomerSearchService); nội dung mới không chứa backtick hay `${` trong template literal; `node scripts/check-owned.js tasks/T3803-auto-labs-review.md` → `check-owned: OK`.
- Validate: dựng bản HEAD sạch trong thư mục tạm, phủ `js/data/labs-review.js` hiện tại lên và chạy `node scripts/build-light-index.js` + `node scripts/validate.js` → `OK — không có lỗi.` (Debug lab review: 15). Tại worktree chính lúc chạy, validate/build toàn cục đang gãy vì `js/data/q-java.js` (file ngoài phạm vi sở hữu của task này, đang được agent khác sửa dở với lỗi backtick quanh dòng 19405–19412) và lỗi kéo theo của nó; output validate tại worktree chính không có lỗi nào tên `labs-review.js`. Cần chạy lại `node scripts/build-light-index.js` ở worktree chính sau khi file q-java được sửa xong.
- Không git commit/push; chỉ sửa `js/data/labs-review.js` và file task này.
Reviewed-by: kilo (T3803R)
