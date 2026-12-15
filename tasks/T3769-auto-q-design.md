# T3769 — 3 câu hỏi Senior Java (design) vào q-system-design.js

Status: DONE
Agent: kilo
Owns: `js/data/q-system-design.js`
After: T3754

Thêm **3 câu hỏi phỏng vấn mới** (topic: design) vào `js/data/q-system-design.js`. Id nối tiếp id lớn nhất của topic (`node scripts/qtool.js list js/data/q-system-design.js`); đọc danh sách để **không trùng ý**.

Chủ đề: thiết kế hệ thống đặt lịch khám cho chuỗi 50 phòng khám (giữ slot, hết hạn giữ chỗ, lịch bác sĩ), import file Excel 500.000 dòng không làm treo app, xuất hoá đơn điện tử gửi cơ quan thuế với retry và đối soát.

> **Tỉ lệ level:** ít nhất 40% số câu phải là `level: 'mid'` (câu nền tảng Senior phải nắm chắc: cơ chế cơ bản, so sánh 2 lựa chọn, lỗi phổ biến), phần còn lại senior/lead.

> Vòng 9 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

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

- Đã thêm 3 câu vào `js/data/q-system-design.js` (id nối tiếp sau design-106, diff thuần thêm ở đuôi file, không sửa mục cũ): `design-107` (mid) sinh slot từ template ca làm việc — đổi template 15→20 phút và kỳ nghỉ chỉ sinh lại slot AVAILABLE sau mốc đóng băng 48 giờ, slot đã đặt giữ bản chụp thời lượng; `design-108` (mid) import Excel 500.000 dòng — ánh xạ cột theo tên tiêu đề đã chuẩn hoá + template có phiên bản, kiểm tra trước ở hàng tiêu đề, ép kiểu từng ô (số điện thoại bị nuốt số 0, ngày seri, tiền theo locale, công thức không có giá trị lưu kèm) và báo lỗi theo số dòng vật lý; `design-109` (lead) hoá đơn điện tử — chuỗi hoá đơn điều chỉnh/thay thế tham chiếu mã gốc, trạng thái UNKNOWN khi timeout phải tra cứu trước khi gửi lại cùng số và đóng băng hoá đơn thay thế, dãy số không dùng lại. Tỉ lệ mid 2/3 (67%, đạt ≥40%).
- Các góc trên chọn vì chủ đề đã được viết nhiều vòng trước (design-071/072/073, 074/075/076, 080–088, 092–094, 099–101): giữ slot/hết hạn, import bất đồng bộ/chunking/resume/partial failure và retry/DLQ/đối soát hoá đơn đã có; ba câu mới đi vào sinh slot từ template, ánh xạ/ép kiểu ô và vòng đời hoá đơn điều chỉnh + UNKNOWN — chưa trùng ý. Không viết về các chủ đề bão hoà đã liệt kê.
- Nghiệm thu: `node --check js/data/q-system-design.js` OK; `node scripts/qtool.js check js/data/q-system-design.js` OK; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` in `OK — không có lỗi.` (cảnh báo cũ ở q-frontend.js/path.js không thuộc file sở hữu); `node scripts/check-owned.js tasks/T3769-auto-q-design.md` in `check-owned: OK`. Lưu ý: lúc chạy lần đầu, `q-aws.js` của agent khác đang sửa dở gây lỗi cú pháp làm build-light-index dừng; sau khi file đó được sửa xong đã chạy lại toàn bộ nghiệm thu và OK. Không commit.
Reviewed-by: kilo (T3769R)
