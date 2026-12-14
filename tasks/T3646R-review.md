# T3646R — Fact-check nội dung mới của T3646

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3646 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `core-032` (sửa 1 lỗi): câu mới viết "`Hibernate.isInstance` (6.2) và `getClassLazy` (6.3) để tránh phần lớn việc khởi tạo" là sai một nửa. Theo javadoc Hibernate 6.2–6.6 trên docs.hibernate.org: `Hibernate.isInstance` "This operation will initialize a proxy by side effect" (Since 6.2) — tức cũng phát sinh query/ném lỗi khi session đóng như `Hibernate.getClass`, không tránh khởi tạo. Chỉ `Hibernate.getClassLazy` (Since 6.3) mới "initialization is avoided if possible", và vẫn phải initialize khi entity type có subclasses. Đã sửa câu đó cho đúng; các phần mới còn lại của core-032 (`instanceof` với proxy subclass không buộc khởi tạo, `Hibernate.getClass` initialize by side-effect) đã đối chiếu javadoc và giữ nguyên.
- `core-034`: không có lỗi. Đối chiếu tài liệu Oracle `RoundingMode.HALF_EVEN`: tương ứng IEEE 754 `roundTiesToEven` (chế độ mặc định của IEEE 754 cho float/double), "statistically minimizes cumulative error when applied repeatedly" — khớp câu mới về giảm bias và không phải chuẩn cho mọi báo cáo.
- `core-036`: không có lỗi. Đối chiếu tài liệu HotSpot (docs.oracle.com, mục Escape Analysis): C2 "eliminates locks for objects that do not globally escape", điển hình StringBuffer/Vector dùng cục bộ — khớp claim lock elision. Biased locking: tắt mặc định ở JDK 15 (JEP 374) và gỡ/obsolete ở JDK 18 (OpenJDK wiki + JDK-8256425) — khớp câu mới.
- `core-038`: không có lỗi. Deadlock class-init là treo chờ khoá, không sinh exception; `NoClassDefFoundError` không cause chỉ xảy ra sau khi `<clinit>` ném lỗi (đoạn "Bẫy thường gặp" đã có từ trước), nên việc bỏ câu cũ gán NoClassDefFoundError cho deadlock và thay bằng "pod treo không có exception, chỉ jstack thấy vòng chờ" là đúng.
- `core-039`: không có lỗi. Đối chiếu JDK 20 Release Notes (JDK-8291660): từ JDK 20 `BreakIterator` tuân thủ Extended Grapheme Clusters UAX #29; trước đó "simply breaks at the code point boundaries" (ví dụ cờ US, emoji ZWJ gia đình bị tách) — khớp claim JDK 20+/JDK 17 trở xuống và gợi ý ICU4J cho JDK cũ.
- Nghiệm thu: `node scripts/validate.js` → OK (lần đầu bị timeout 120s của shell, chạy lại với timeout lớn thì in `OK — không có lỗi.`). Cảnh báo còn lại (related-index/search-index cũ, bài học patterns ngoài PATH) là tồn đọng có sẵn từ các thay đổi khác trong worktree, không thuộc file sở hữu của task này.
