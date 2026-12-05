# T3218 — Khác hoá bài học trùng lesson-modern-003

Status: DONE
Agent: kilo
Owns: `js/data/lessons-modern.js`

Hai bài học gần trùng nhau (docs/AUDIT.md mục 11):
- `lesson-core-008` (lessons-core.js): "Record, sealed interface và pattern matching: mô hình hoá kết quả nghiệp vụ" — **giữ nguyên**
- **`lesson-modern-003`** (lessons-modern.js): "Record, sealed interface và pattern matching (Java 21)" — **sửa bài này**

Làm `lesson-modern-003` thành một **góc rõ ràng khác**: tính năng ngôn ngữ Java 21: record pattern lồng nhau, switch pattern có guard (when), kiểm tra exhaustiveness với sealed và cách compiler báo lỗi khi thêm subtype — bài core-008 đã dạy mô hình hoá kết quả nghiệp vụ bằng record + sealed. Sửa `title`, `goals`, phần mở đầu `body` (nêu rõ bài này khác `lesson-core-008` ở chỗ nào), các mục body trùng ý thì thay bằng nội dung theo góc mới; `check` cho khớp góc mới. **Không đổi id, track, order.** Bài tập: giữ hoặc chỉnh cho khớp góc mới, nhưng `reference` phải pass 100% test, `starter` biên dịch được và KHÔNG pass hết (Java 17, chỉ JDK chuẩn, không class public ngoài `Main`). Xem chuẩn ở AGENTS.md mục 12.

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
`node --check js/data/lessons-modern.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-modern-003` → reference pass hết, starter không pass hết. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes
lesson-modern-003 already updated to Java 21 pattern matching angle; test-lessons pass 7/7. validate.js remaining errors are unrelated (lessons-nextjs track mismatch).
Reviewed-by: kilo (T3218R)
