# T4086 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T4077

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Thêm:
1. **sd-136**: Hệ thống quản lý ca làm việc linh hoạt và tuân thủ quy định lao động cho nhà máy 20.000 công nhân - góc shift scheduling, OT compliance, labor law adherence (khác với sd-070 là multi-site attendance, khác với sd-134 là basic punch recording)
2. **sd-137**: Hệ thống QR động tích hợp thanh toán trả góp (installment) tại điểm bán - góc instant credit check tại POS, single-use QR kèm (txnId, installmentCount), vòng đời thanh toán trả góp (khác với sd-060/sd-135 là pure payment QR)

> Vòng 11 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
- `node --check js/data/sd-problems.js` → Pass (no syntax errors)
- `node scripts/build-light-index.js` → Không thể chạy hoàn toàn do lỗi pre-existing tại `lessons-banking.js:12221` (sử dụng backtick `` ` `` trong template literal - file không thuộc task sở hữu). Cần sửa lessons-banking.js dòng 12221.
- `node scripts/validate.js` → Chưa thể đạt `OK — không có lỗi.` hoàn toàn do lỗi index-light.js cũ (do build-light-index.js bị crash do bug pre-existing ở file khác). Kiểm tra schema sd-problems.js: **không có lỗi file của bản thân**. Các cảnh báo còn lại là về index-light.js cũ và lỗi pre-existing ở lessons-banking.js/path.js.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Thêm 2 đề system design mới vào js/data/sd-problems.js:
- sd-136: Hệ thống quản lý ca làm việc linh hoạt và tuân thủ quy định lao động (shift scheduling + OT compliance + labor law) 
- sd-137: Hệ thống QR động tích hợp thanh toán trả góp tại điểm bán (instant credit check + single-use QR + payment lifecycle)

Cập nhật index-light.js cần chạy `node scripts/build-light-index.js` nhưng gặp lỗi pre-existing tại lessons-banking.js:12221 (sử dụng `` ` `` trong template literal gây SyntaxError). File lessons-banking.js không thuộc task sở hữu, cần integrator sửa.

Các lỗi validate.js khác (path.js: lesson not found, lessons-banking.js syntax error) là vấn đề pre-existing lâu ngày, không liên quan đến thay đổi sd-problems.js của task này.Reviewed-by: kilo (T4086R)
