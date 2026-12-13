# T3441 — System design: 2 đề mới vào sd-problems.js

Status: DONE
Agent: kilo
Owns: `js/data/sd-problems.js`
After: T3412

Thêm **2 đề system design mới** vào `js/data/sd-problems.js` (id `sd-NNN` nối tiếp đề cuối). **Đọc kỹ 2–3 đề có sẵn** và giữ đúng schema (id, title, kind, level, prompt, phases, rubric, reference, followups, related) cùng độ sâu: yêu cầu chức năng/phi chức năng, ước lượng tải có phép tính, API, data model, kiến trúc (~~~seq cho luồng chính), deep dive điểm khó, trade-off, sự cố hay gặp. Đọc danh sách tiêu đề đề cũ để **không trùng**.

Đề: (1) **Hệ thống trả góp / BNPL**: duyệt hạn mức trong 3 giây, lịch trả nợ, nhắc nợ, phạt trễ hạn, đối soát với đối tác bán hàng. (2) **Hệ thống eKYC mở tài khoản online**: chụp CCCD + selfie, đọc chip NFC, hàng đợi duyệt thủ công, lưu ảnh an toàn, 50.000 hồ sơ/ngày.

> Vòng 8 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Không viết thêm** về các chủ đề đã có quá nhiều bài/câu: circuit breaker, idempotency key, Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit, cache stampede. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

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

- Đã thêm 2 đề `sd-106`, `sd-107` vào `js/data/sd-problems.js` (đếm trước 107 mục/id lớn nhất sd-105, sau 109 mục; diff thuần thêm, 0 dòng xoá). Chạy `node scripts/build-light-index.js` sinh lại `js/data/index-light.js`.
- Góc chọn vì các vòng trước đã có BNPL duyệt 3 giây/đối soát (sd-068/080/094), funding/settlement (sd-053/072) và tất toán trước hạn (sd-104); eKYC CCCD+selfie+NFC (sd-044/056/069/095), tự động hoá OCR/forensics (sd-073) và vòng đời/xoá sinh trắc (sd-105):
  - `sd-106` BNPL: đổi/trả hàng, hoàn tiền một phần và tranh chấp với merchant — RMA, chỉ đảo nợ sau khi kho xác nhận đã nhận/kiểm hàng, ba ngăn tiền (giảm dư nợ, dư có hoàn về tài khoản đã xác minh, cấn trừ quyết toán), holdback/reserve, đối soát ba chiều, chống lạm dụng trả hàng.
  - `sd-107` eKYC: chống tấn công tiêm giả mạo (camera ảo/deepfake) — phân biệt presentation attack với injection attack, bốn lớp phòng thủ (kiểm chứng thiết bị, bút ký nguồn khung hình kèm cảm biến, liveness/đối chiếu mặt ở máy chủ, chip NFC có chữ ký số và giới hạn của nó), chế độ tăng cường theo cụm thiết bị/IP và hàng đợi duyệt theo điểm rủi ro ở quy mô 50.000 hồ sơ/ngày.
  - Không xoáy các chủ đề cấm thêm (circuit breaker, idempotency key, token bucket…); chống trùng hồ sơ trả hàng dùng khoá nghiệp vụ return_ref của merchant.
- Nghiệm thu: `node --check js/data/sd-problems.js` đạt; `node scripts/check-owned.js tasks/T3441-auto-sd.md` in `check-owned: OK (js/data/sd-problems.js)`; validate không báo lỗi nào của sd-problems.js. Lưu ý: lúc nghiệm thu, `node scripts/validate.js` toàn cục đang báo lỗi ở `js/data/clean.js` (clean-006..009, file agent khác đang sửa dở trong worktree chung, baseline đầu phiên chạy OK) — integrator chạy lại sau khi agent đó hoàn tất.
Reviewed-by: kilo (T3441R)
