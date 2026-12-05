# T3217 — Khác hoá bài học trùng lesson-testing-020

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`

Hai bài học gần trùng nhau (docs/AUDIT.md mục 11):
- `lesson-testing-014` (lessons-testing.js): "Test code phụ thuộc thời gian bằng Clock cố định — tính phí trễ hạn theo ngày" — **giữ nguyên**
- **`lesson-testing-020`** (lessons-testing.js): "Test code phụ thuộc thời gian bằng Clock cố định: TTL cache, trượt hạn và mốc gia hạn" — **sửa bài này**

Làm `lesson-testing-020` thành một **góc rõ ràng khác**: Clock cố định cho TTL cache, trượt hạn (sliding expiration) và mốc gia hạn — đổi tiêu đề/mục tiêu cho khác hẳn bài 014 (tính phí trễ hạn theo ngày). Sửa `title`, `goals`, phần mở đầu `body` (nêu rõ bài này khác `lesson-testing-014` ở chỗ nào), các mục body trùng ý thì thay bằng nội dung theo góc mới; `check` cho khớp góc mới. **Không đổi id, track, order.** Bài tập: giữ hoặc chỉnh cho khớp góc mới, nhưng `reference` phải pass 100% test, `starter` biên dịch được và KHÔNG pass hết (Java 17, chỉ JDK chuẩn, không class public ngoài `Main`). Xem chuẩn ở AGENTS.md mục 12.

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
`node --check js/data/lessons-testing.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-testing-020` → reference pass hết, starter không pass hết. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

Đã sửa `lesson-testing-020` trong `js/data/lessons-testing.js` (id, track, order giữ nguyên):
- title: 'Cache TTL với sliding expiration: test bằng Clock cố định và fake clock' (khác hẳn lesson-testing-014 tính phí trễ hạn theo ngày).
- goals viết lại theo góc TTL cache + sliding expiration + mốc gia hạn.
- body viết lại: mở đầu nêu rõ khác lesson-testing-014 ở chỗ nào; các mục trùng ý (giải thích Clock chung, ví dụ fixed/offset, bảng clock, bẫy production, trả lời mẫu, liên hệ phỏng vấn) thay bằng nội dung theo góc cache TTL; giữ ví dụ đời thực cache vàng.
- exercise `ExpiringCache` giữ nguyên (đã khớp góc TTL cache): reference pass 7/7, starter biên dịch được và không pass hết (xem test-lessons.js).
- check giữ 3 câu đã khớp góc TTL cache.
Không đổi id khác, không xoá mục, không sửa file khác.

Validate: `node scripts/qtool.js check js/data/lessons-testing.js lesson-testing-020` → OK (6 lỗi còn lại là của `js/data/lessons-nextjs.js`, file không liên quan, không do task này và không được sửa). `node scripts/build-light-index.js` đã chạy, `node scripts/test-lessons.js lesson-testing-020` → RESULT 7/7.Reviewed-by: kilo (T3217R)
