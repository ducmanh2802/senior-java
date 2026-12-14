# T3649R — Fact-check nội dung mới của T3649

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3649 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `core-032` (đã sửa): bản mới của T3649 gộp `Hibernate.isInstance(o, EntityClass)` (6.2) chung với `getClassLazy` như cách "tránh phần lớn việc khởi tạo" — ngược cơ chế. Theo Javadoc Hibernate 6.2/6.3, `isInstance` vẫn initialize proxy by side effect giống `getClass`; chỉ `getClassLazy` (6.3) mới tránh khởi tạo khi có thể, và vẫn phải initialize khi entity có subclass để xác định đúng class thật. Đã sửa câu tương ứng trong `q-java.js` cho đúng như vậy (phần `instanceof`/proxy và `getClass` initialize giữ nguyên vì đúng).
- `core-034`: không có lỗi kiến thức — `HALF_EVEN` giảm sai số tích lũy (Javadoc `RoundingMode`: statistically minimizes cumulative error) và ứng với `roundTiesToEven` mặc định của IEEE 754; câu mới đã bỏ khẳng định "chuẩn kế toán" cũ. Giữ nguyên.
- `core-036`: không có lỗi — lock elision khi object không thoát toàn cục (điển hình `StringBuffer` dùng cục bộ) đúng theo tài liệu escape analysis của HotSpot; biased locking tắt mặc định từ JDK 15 (JEP 374) và bị gỡ ở JDK 18 đúng timeline. Giữ nguyên.
- `core-038`: không có lỗi — deadlock class-init chỉ treo chờ lock, không sinh exception/NoClassDefFoundError (lỗi đó chỉ xảy ra ở các lần chạm sau khi `<clinit>` đã fail, vẫn được giữ ở Senior tip). Giữ nguyên.
- `core-039`: không có lỗi — `BreakIterator` tuân thủ extended grapheme cluster từ JDK 20 (JDK-8291660, ghi trong JDK 20 release notes), trước đó tách theo code point nên sai với ZWJ/cờ/skin-tone. Giữ nguyên.
- Kiểm tra: `node scripts/validate.js` → `OK — không có lỗi.` (còn warning cũ về related/search index và lesson-patterns không thuộc file này sở hữu); `node scripts/check-owned.js tasks/T3649R-review.md` → `check-owned: OK (js/data/q-java.js)`. Không thêm/xoá mục, không sửa nội dung đã có ở HEAD ngoài các đoạn mới trên.
