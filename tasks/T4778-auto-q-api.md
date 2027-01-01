# T4778 — 3 câu hỏi Senior Java (api) vào q-api.js

Status: DONE
Agent: kilo
Owns: `js/data/q-api.js`
After: T4756

Thêm **3 câu hỏi phỏng vấn mới** (topic: api) vào `js/data/q-api.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-api.js`); đọc danh sách để **không trùng ý**.

Chủ đề: versioning API khi có 40 client mobile không update kịp, thiết kế lỗi chuẩn RFC 9457 (ProblemDetail trong Spring 6), webhook gửi cho đối tác: ký HMAC, retry, thứ tự, chống replay.

> Vòng 14 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-api.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm `api-103` (lead), `api-104` (senior), `api-105` (senior) vào `js/data/q-api.js` bằng `node scripts/qtool.js append` (chỉ thêm: +261/-0, 102 → 105 câu, không sửa mục cũ).

Góc chọn (vì 091/098/100/050/085 đã phủ additive, deprecate field, gateway routing, expand-contract, thêm tính năng):
- `api-103`: giữ nhiều version REST trong cùng một service — route/path vs header, domain chung + adapter/DTO, một schema + expand/contract, test contract/replay/canary, hạn mức 2 major, brownout/410 + Sunset.
- `api-104`: 401/403 qua Spring Security (`AuthenticationEntryPoint`/`AccessDeniedHandler`, `@PreAuthorize`/`AuthorizationDeniedException` 6.1+) sang ProblemDetail + `WWW-Authenticate` (RFC 6750), extension code, chống dò tài khoản bằng 404/generic, test/metric — khác 018/092/101/099/086 (model lỗi chung, validation, WebFlux, phía client).
- `api-105`: webhook ký raw byte khi body nén (gzip/charset/BOM/Transfer-Encoding), vì sao parse-serialize làm hỏng HMAC, JWS RFC 7515 và HTTP Message Signatures RFC 9421, debug mismatch bằng hash bytes, replay không nonce (timestamp + delivery id + dedup atomic), retry/order theo aggregate — khác 087/093/102/052/090 (ký/retry/order cơ bản).

Kiểm tra: `node --check` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (lúc giữa làm việc có lỗi tạm ở bug-083/084 của `js/data/bugs.js` do agent khác, đã được sửa; `node scripts/validate.js js/data/q-api.js` và `node scripts/check-owned.js` → OK). Warning pre-existing ở related-index/search-index chưa rebuild và điểm predict steps (không phải lỗi, không thuộc task). Không commit. `js/data/index-light.js` là file sinh ra bởi `build-light-index` theo yêu cầu task.
Reviewed-by: opencode (T4778R)
