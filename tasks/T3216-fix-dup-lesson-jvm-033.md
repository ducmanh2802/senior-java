# T3216 — Khác hoá bài học trùng lesson-jvm-033

Status: DONE
Agent: kilo
Owns: `js/data/lessons-jvm.js`

Hai bài học gần trùng nhau (docs/AUDIT.md mục 11):
- `lesson-jvm-029` (lessons-jvm.js): "Đọc thread dump: tìm deadlock và lock bị chờ nhiều nhất" — **giữ nguyên**
- **`lesson-jvm-033`** (lessons-jvm.js): "Đọc thread dump: tìm deadlock và lock bị chờ nhiều nhất" — **sửa bài này**

Làm `lesson-jvm-033` thành một **góc rõ ràng khác**: so sánh nhiều thread dump liên tiếp để tìm hot monitor (lock bị chờ nhiều nhất) và thread kẹt qua 3 lần dump — không phải deadlock; bài 029 đã dạy tìm deadlock (hai bài đang trùng tên y hệt). Sửa `title`, `goals`, phần mở đầu `body` (nêu rõ bài này khác `lesson-jvm-029` ở chỗ nào), các mục body trùng ý thì thay bằng nội dung theo góc mới; `check` cho khớp góc mới. **Không đổi id, track, order.** Bài tập: giữ hoặc chỉnh cho khớp góc mới, nhưng `reference` phải pass 100% test, `starter` biên dịch được và KHÔNG pass hết (Java 17, chỉ JDK chuẩn, không class public ngoài `Main`). Xem chuẩn ở AGENTS.md mục 12.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-jvm-033` → reference pass hết, starter không pass hết. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
- Đã sửa `lesson-jvm-033` (js/data/lessons-jvm.js) thành góc khác hẳn `lesson-jvm-029`:
  - `title` mới: "So sánh nhiều thread dump: tìm hot monitor và thread kẹt qua các lần chụp".
  - `goals` viết lại theo góc so sánh nhiều dump (5 mục); `body` (9138 ký tự) mở đầu bằng mục "Bài này khác lesson-jvm-029 ở chỗ nào", dạy quy trình chụp 3–5 dump → lập bản đồ từng dump → tìm thread kẹt (stuck) qua mọi dump → tìm hot monitor (khoá BLOCKED nhiều nhất, lấy max qua các dump) → phân biệt với deadlock và treo I/O; có Ví dụ đời thực + Trả lời mẫu + Senior tip; kết bằng "### Liên hệ phỏng vấn".
  - `exercises[0]` viết lại thành `MultiDumpAnalyzer` (nhận List<String> nhiều dump): `findStuckThreads()`, `hotMonitor()`, `countByState()`; `check` đổi 4 câu cho khớp góc mới; `tags` cập nhật.
  - Không đổi `id`, `track`, `order` (jvm/33). Chỉ vùng object 033 thay đổi (diff xác nhận id 029/034 là context, không đụng).
- Kiểm tra: `node --check js/data/lessons-jvm.js` OK; `node scripts/build-light-index.js` OK; `node scripts/test-lessons.js lesson-jvm-033` → reference PASS 5/5, starter biên dịch được và KHÔNG pass hết.
- `node scripts/validate.js`: KHÔNG có lỗi nào ở `lessons-jvm.js` (grep "lessons-jvm" → rỗng). Validate vẫn in LỖI ở các file KHÁC không thuộc task này (labs-gc.js, lessons-autotest.js, lessons-devops.js, lessons-testing.js — đã bị agent khác sửa trong working tree trước khi task chạy). Theo luật 3 AGENTS.md, không tự sửa file ngoài quyền sở hữu; đề nghị integrator/task chủ sở hữu các file đó xử lý.
- Không commit (theo luật 4).
Reviewed-by: kilo (T3216R)
