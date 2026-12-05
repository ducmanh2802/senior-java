# T3213 — Khác hoá bài học trùng lesson-collections-016

Status: DONE
Agent: kilo
Owns: `js/data/lessons-collections.js`

Hai bài học gần trùng nhau (docs/AUDIT.md mục 11):
- `lesson-collections-012` (lessons-collections.js): "Iterator fail-fast và ConcurrentModificationException" — **giữ nguyên**
- **`lesson-collections-016`** (lessons-collections.js): "Iterator fail-fast và ConcurrentModificationException: xoá phần tử đúng cách" — **sửa bài này**

Làm `lesson-collections-016` thành một **góc rõ ràng khác**: các cách xoá/sửa phần tử đúng khi đang duyệt (Iterator.remove, removeIf, ListIterator.set, duyệt bản sao, CopyOnWriteArrayList) và so sánh chi phí — bài 012 đã dạy cơ chế modCount/fail-fast. Sửa `title`, `goals`, phần mở đầu `body` (nêu rõ bài này khác `lesson-collections-012` ở chỗ nào), các mục body trùng ý thì thay bằng nội dung theo góc mới; `check` cho khớp góc mới. **Không đổi id, track, order.** Bài tập: giữ hoặc chỉnh cho khớp góc mới, nhưng `reference` phải pass 100% test, `starter` biên dịch được và KHÔNG pass hết (Java 17, chỉ JDK chuẩn, không class public ngoài `Main`). Xem chuẩn ở AGENTS.md mục 12.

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
`node --check js/data/lessons-collections.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js lesson-collections-016` → reference pass hết, starter không pass hết. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- Đã khác hoá lesson-collections-016 khỏi lesson-collections-012 (giữ nguyên 012): 012 dạy cơ chế modCount/fail-fast; 016 tập trung vào 5 cách xoá/sửa đúng khi đang duyệt (iterator.remove(), removeIf(), chỉ số lui, ListIterator.set(), lặp bản sao, CopyOnWriteArrayList) và bảng so sánh chi phí O(n)/O(n²)/O(n) bộ nhớ.
- Thay đổi chỉ trong `js/data/lessons-collections.js`, lesson `lesson-collections-016`: title, goals, toàn bộ body, exercises (giữ bài removeOutOfStock, bài thứ hai đổi thành TagNormalizer dùng ListIterator.set), check (4 câu theo góc mới), tags. Giữ id/track/order/level/minutes/related.
- Bài tập: reference pass 100% (5/5 + 4/4), starter biên dịch được và không pass hết, JDK 17, chỉ java.util.*, không class public ngoài Main.
- Quy tắc AGENTS.md tuân thủ: không backtick/${} trong nội dung, tiếng Việt có dấu, qtool apply (khoá file, verify đối tượng) cho mọi lần sửa dữ liệu; index-light.js sinh lại bằng build-light-index (bắt buộc theo mục 6 AGENTS.md).
- Kết quả kiểm tra: node --check OK; build-light-index OK; validate.js — không lỗi trong lessons-collections.js (6 LỖI còn lại ở lessons-nextjs.js là file chưa theo dõi của công tác khác, không thuộc quyền sở nhiệm task này, không sửa); test-lessons.js lesson-collections-016 → 2/2 bài tập OK. Không git commit.
Reviewed-by: kilo (T3213R)
