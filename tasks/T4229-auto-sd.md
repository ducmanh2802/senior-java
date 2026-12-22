# T4229 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T4190

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống trả góp / BNPL**: duyệt hạn mức trong 3 giây, lịch trả nợ, nhắc nợ, phạt trễ hạn, đối soát với đối tác bán hàng. (2) **Hệ thống eKYC mở tài khoản online**: chụp CCCD + selfie, đọc chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/sd-problems.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 2 đề system design mới vào `js/data/sd-problems.js`:

1. **sd-146** — Hệ thống trả góp (BNPL): quản lý vòng đời khoản vay — trả trước (full/partial), restructure khi nợ xấu (quá hạn >= 2 kỳ), đối soát merchant T+1, state machine loan/repayment, audit 7 năm. Góc khác với sd-040 (BNPL cơ bản tập trung scoring + tạo schedule): đề này đào sâu lifecycle management (early repayment, restructure, bad debt).
2. **sd-147** — Hệ thống eKYC mở tài khoản online: xác thực video thời gian thực (liveness detection) + chống deepfake, challenge ngẫu nhiên (blink/head turn/speak number), deepfake detection model, hàng đợi duyệt thủ công ưu tiên confidence thấp, lưu trữ an toàn (AES-256, KMS, presigned URL, access log), GPU fleet sizing + fallback CPU. Góc khác với sd-041 (eKYC cơ bản tập trung OCR + face match + NFC): đề này đào sâu video liveness + anti-spoofing.

Cả 2 đề đều: schema đầy đủ (id, title, kind, level, prompt, phases 5 giai đoạn, rubric 8 ý, reference chi tiết có ~~~sql, ~~~seq, ~~~text, followups 4 câu, related), tiếng Việt có dấu, không dùng backtick/${ trong template literal, có bảng ước lượng có phép tính, state machine, mô hình dữ liệu, giám sát, senior tip.

Nghiệm thu:
- `node --check js/data/sd-problems.js` → OK
- `node scripts/build-light-index.js` → OK (682.6 KB)
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4229-auto-sd.md` → `check-owned: OK (js/data/sd-problems.js)`
Reviewed-by: kilo (T4229R)
