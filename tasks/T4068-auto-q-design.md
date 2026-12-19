# T4068 — 3 câu hỏi Senior Java (design) vào q-system-design.js

Status: DONE
Agent: kilo
Owns: `js/data/q-system-design.js`
After: T4033

Thêm **3 câu hỏi phỏng vấn mới** (topic: design) vào `js/data/q-system-design.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-system-design.js`); đọc danh sách để **không trùng ý**.

Chủ đề: thiết kế hệ thống đặt lịch khám cho chuỗi 50 phòng khám (giữ slot, hết hạn giữ chỗ, lịch bác sĩ), import file Excel 500.000 dòng không làm treo app, xuất hoá đơn điện tử gửi cơ quan thuế với retry và đối soát.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 3 câu vào `js/data/q-system-design.js` (chỉ thêm, không sửa mục cũ; qtool append kiểm tra object cũ không đổi):
- `design-113` (mid): chuỗi khám lặp lại — tách chuỗi (series) và lần hẹn (occurrence), ngoại lệ một buổi vs phiên bản cả chuỗi, mở rộng theo cửa sổ idempotent, nghỉ phép/ hết slot chuyển NEEDS_REVIEW, đếm buổi/múi giờ, thanh toán theo từng buổi.
- `design-114` (mid): ghi 500.000 dòng vào PostgreSQL — COPY staging UNLOGGED vs JDBC batch, transaction/commit theo lô, index/constraint (CREATE INDEX CONCURRENTLY), lock (COPY FROM mạnh hơn, staging tách bảng đích), checkpoint và resume (COPY không đọc theo offset), idempotency; ví dụ số liệu coherent (18 phút/12 GB WAL/trễ 4 phút/p95 650ms → 9 phút/4 GB/30 giây/210ms).
- `design-115` (lead): đối soát hai chiều hoá đơn ↔ thanh toán/ngân hàng — allocation nhiều dòng, paid_amount là tổng allocation, unique(provider, provider_ref), reconciliation_item có lý do/owner/hạn, journal_entry unique để bút toán một lần, hoàn tiền/điều chỉnh không sửa hoá đơn gốc, phân biệt timing vs thật, webhook retry, phí/tỷ giá, nhiều cổng/ngân hàng.

Tỉ lệ level: 2/3 mid (66,7%, đạt ≥ 40%) + 1 lead. Mỗi câu có **Tóm tắt:**, cơ chế từng bước, code/SQL ≤ 30 dòng, bảng trade-off, pitfall production, **Ví dụ đời thực** có số liệu, **Trả lời mẫu** 150–220 từ, `> Senior tip:`, 3 câu follow, không backtick/`${`/HTML trong nội dung.

Chọn góc mới vì design-071…112 đã phủ: cơ bản giữ slot/TTL, chống double-booking, template/snapshot, reschedule, bác sĩ nghỉ/rebook, backup-DR, nhắc lịch; import streaming/ánh xạ/ép kiểu/partial failure/resume/upsert/cha-con; gửi hoá đơn/retry/schema/UNKNOWN/điều chỉnh/DLQ. Ba góc trên là recurrence + sửa từng buổi, cơ chế bulk load vào DB, và đối soát hoá đơn với thanh toán (không phải gửi thuế).

Kết quả kiểm tra: `node --check js/data/q-system-design.js` OK; `node scripts/build-light-index.js` OK (index-light có design-113/114/115); `node scripts/check-owned.js tasks/T4068-auto-q-design.md` → `check-owned: OK`; `node scripts/qtool.js check js/data/q-system-design.js` → OK (chỉ 1 lỗi ở file khác). `node scripts/validate.js` tại thời điểm ghi DONE còn lỗi ngoài phạm vi: `js/data/labs-thread-test.js` (file untracked của agent khác, chưa khai báo trong `js/core/data-manifest.js`, tồn tại từ trước) và `js/data/q-aws.js` (ký tự Trung "哪些" ở aws-156, file agent khác đang sửa, mtime 09:41) — không có lỗi nào thuộc `q-system-design.js`; theo luật sở hữu file không sửa các file này. Không commit, không branch, không sửa file khác.
Reviewed-by: kilo (T4068R)
