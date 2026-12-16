# T3862 — 3 câu hỏi Senior Java (design) vào q-system-design.js

Status: DONE
Agent: kilo
Owns: `js/data/q-system-design.js`
After: T3852

Thêm **3 câu hỏi phỏng vấn mới** (topic: design) vào `js/data/q-system-design.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-system-design.js`); đọc danh sách để **không trùng ý**.

Chủ đề: thiết kế hệ thống đặt lịch khám cho chuỗi 50 phòng khám (giữ slot, hết hạn giữ chỗ, lịch bác sĩ), import file Excel 500.000 dòng không làm treo app, xuất hoá đơn điện tử gửi cơ quan thuế với retry và đối soát.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

> Vòng 10 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

Đã thêm 3 câu vào js/data/q-system-design.js với id nối tiếp design-109: design-110 (mid), design-111 (senior), design-112 (lead). Mức: 1 mid / 1 senior / 1 lead (với 3 câu không thể vừa có 1 lead vừa đạt 40% mid, cần 2 mid; chọn đầy đủ 3 mức và đúng yêu cầu "1 câu lead" của đặc tả).

Chủ đề và góc chọn (tránh trùng ý đã có trong file):
- design-110: giữ slot hẹn khám 15 phút + hết hạn giữ chỗ cho chuỗi 50 phòng khám (conditional UPDATE `hold_until`, job dọn dẹp, callback kiểm tra `hold_until > now()`, hoàn tiền thay vì ép bán). Khác design-016 (giả vé concert, tải choáng, phòng chờ ảo): đây là tình huống đặt lịch thường, tải thấp, không cần waiting room, trọng tâm là no-show và giải phóng slot.
- design-111: sinh và quản lý lịch bác sĩ (khung làm việc theo tuần, thời gian khám theo loại, nghỉ trưa/nghỉ phép, sinh trước 4 tuần, UNIQUE trên start_at). design-044 chỉ nhắc bác sĩ là tài nguyên trong double-booking, chưa quản lý lịch sinh khung.
- design-112: nhập Excel 500.000 dòng không treo app (streaming reader SXSSF, không đọc toàn bộ workbook vào RAM, commit theo lô 1.000, lỗi theo dòng, checkpoint/resume, idempotency key mã băm file + số dòng, worker nhập nhóm riêng). design-045 trình bày kiến trúc import chung; câu này đi sâu về kiểm soát bộ nhớ cho 500k dòng và nhập lại không trùng.

Không viết câu hoá đơn điện tử vì design-109 đã chính xác chủ đề đó (UNKNOWN state, điều chỉnh/thay thế, đối soát).

Tuân thủ: tiếng Việt có dấu đầy đủ, không backtick, không `${`, code Java ≤ 30 dòng có comment, có `**Tóm tắt:**`, bảng trade-off, ví dụ đời thực có số liệu, trả lời mẫu 150–220 từ, `> Senior tip:`, follow 2–3 câu.

Lỗi còn lại của `node scripts/validate.js` nằm ở quiz-gaps.js (file không sở hữu, lỗi từ trước) — không được sửa theo quy tắc chỉ sửa file sở hữu.
Reviewed-by: kilo (T3862R)
