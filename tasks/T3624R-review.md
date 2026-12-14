# T3624R — Fact-check nội dung mới của T3624

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3624 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã rà soát toàn bộ diff so với HEAD trong `js/data/q-java.js` (các câu `core-001`…`core-020` được T3624 sửa). Phần lớn sửa đổi đúng kỹ thuật, đã kiểm chứng: HashMap spread `h ^ (h >>> 16)`; constructor `protected` 4 tham số của `RuntimeException`; `System.exit()`/`Runtime.getRuntime().halt()` làm mất `finally`; generic invariant trong sơ đồ PECS; JDK 18 bỏ `this$0` khi inner không dùng outer (đối chiếu JDK 18 release notes); thêm/loại field vẫn tương thích serialization; `HALF_EVEN` theo quy ước IEEE 754; MySQL `TIMESTAMP` lưu UTC còn `DATETIME` không tự convert; `Comparator.naturalOrder()` ném NPE với phần tử null; resource effectively final từ Java 9; `volatile` đơn độc không đủ atomic cho mẫu check-then-set khi đóng; `EnumSet`/`EnumMap` đều không thread-safe; default/static method từ Java 8, private method từ Java 9; non-blocking của NIO qua `Selector` chủ yếu cho socket, `FileChannel` vẫn blocking; `Files.lines` phải đóng bằng try-with-resources; `transferTo` trả số byte của từng lần gọi và có thể phải gọi lặp (đối chiếu cơ chế sendfile/`copy_file_range`); bỏ số liệu benchmark concat cố định vô căn cứ và flag `-XX:+PrintStringConcat` không tồn tại trên JDK 17 (đã thử chạy thật).
- Đã sửa 3 lỗi kỹ thuật còn lại trong nội dung mới:
  - `core-008`: constructor của inner class **luôn** nhận outer làm tham số đầu tiên kể cả khi field `this$0` bị bỏ (từ JDK 18, với đích biên dịch JDK 18+, trừ một số trường hợp tương thích serialization); sửa câu chữ cũ vốn dễ đọc thành field và constructor đều chỉ sinh khi inner dùng outer.
  - `core-009`: bỏ "đổi tên class" khỏi ví dụ thay đổi không tương thích cần đổi `serialVersionUID` — đổi tên class/package làm dữ liệu cũ không đọc được bất kể SUID (ý này đã có ở bullet kế tiếp).
  - `core-017`: default method có thể dùng private helper khai báo trong chính interface (Java 9), không phải mọi method của interface đều là public.
- Kiểm tra: `node --check js/data/q-java.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo related-index/search-index cũ đến từ worktree dùng chung của agent khác, ngoài file sở hữu); `node scripts/check-owned.js tasks/T3624R-review.md` → `check-owned: OK`. Task này chỉ gồm câu hỏi tự luận, không có bài học/kata mới nên không chạy test-lessons/test-clean.
- Không thêm/xoá câu hỏi hay mục nào; ngoài 3 sửa trên không chỉnh văn phong, độ dài, bố cục.
