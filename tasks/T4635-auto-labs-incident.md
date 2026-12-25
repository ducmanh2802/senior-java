# T4635 — 2 debug lab (incident) vào labs-incident.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`
After: T4592

Đọc AGENTS.md mục 10 (Debug lab) và HẾT các lab trong `js/data/labs-incident.js` để không trùng tình huống. id `lab-incident-NNN` nối tiếp số lớn nhất. Thêm **2 lab** level senior:

(1) **Thundering herd khi cache key nóng hết hạn**: log 3.000 query giống nhau xuống DB trong 2 giây lúc 09:00:00, CPU DB 100%; sửa single-flight/lock, TTL ngẫu nhiên, refresh trước hạn. (2) **Client mobile retry tạo đơn trùng**: log cùng orderRequestId xuất hiện 3 lần cách 5s khi mạng chậm; sửa idempotency key + unique constraint.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals, graceful shutdown / preStop / readiness-liveness probe (track devops đã có 12 bài, tới lesson-devops-035). Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `answer`. `answer` có ### Nguyên nhân gốc / ### Dẫn chứng (trích dòng cụ thể) / ### Cách sửa / ### Phòng ngừa; rubric ≥ 3 ý; hints ≥ 2.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

- Đã thêm `lab-incident-082` và `lab-incident-083` vào `js/data/labs-incident.js`, nối tiếp `lab-incident-081` (incident 83).
- Góc 082 khác 010/045/072: không phải cache key hết hạn theo TTL mà là warm-up 40 pod sau deployment (`maxSurge: 40`, 75 chunk/pod → 3.000 query/2s, 1.200 connection được yêu cầu vs ~280 dành cho price-api, readiness không chờ warm-up). Fix: stagger/one-owner hoặc phân vùng SKU không chồng nhau, pool warm-up riêng, readiness gate, statement_timeout, cảnh báo connection/max_connections.
- Góc 083 khác 011/075: không phải "thêm idempotency key" mà là key vẫn tồn tại nhưng Redis `allkeys-lru` eviction 380.122 key (idem:* chung db0) và không có unique constraint ở DB (migration chưa apply), cộng 9% app cũ không gửi key; 1.850 trùng = 1.240 (eviction + retry) + 610 (app cũ). Fix: DB là nguồn sự thật (`ON CONFLICT`, trạng thái IN_PROGRESS cùng transaction, 422 cho cùng key payload khác), reconciliation/hoàn tiền đơn thừa, app cũ bằng checkout token/update.
- Đã tránh các chủ đề bị cấm: cache stampede theo TTL, idempotency cơ bản, Redis distributed lock, circuit breaker, token bucket, virtual threads, probe/shutdown, 4 golden signals.
- Kiểm tra: `node --check js/data/labs-incident.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js labs-incident.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4635-auto-labs-incident.md` → `check-owned: OK`.
- Lưu ý: full `node scripts/validate.js` đang bị lỗi ở bài học của task khác (không thuộc file tôi sở hữu, đang thay đổi theo thời gian do agent khác: đã thấy `lesson-banking-053/054`, `lesson-collections-032/033`, `lesson-architecture-022` body/check thiếu), nên không sửa các file đó. Với file của tôi, `node scripts/validate.js labs-incident.js` → `OK — không có lỗi.` và `check-owned: OK`. `build-light-index.js` đã sinh lại `js/data/index-light.js` và cập nhật `js/data/added-dates.js` (file sinh ra theo script). Không git commit/push.
Reviewed-by: kilo (T4635R)
