# T4079R — Fact-check nội dung mới của T4079

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4079 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fact-check 20 câu mới qz-core-021..074 trong js/data/quiz-java.js (thay toàn bộ nội dung cũ do model free viết): equals/hashCode, HashMap collision, StringBuilder vs String +, Integer cache (-128..127), checked/unchecked, try-with-resources (đóng ngược thứ tự + suppressed), instanceof erase, static method hiding, pass-by-value tham chiếu, final tham chiếu, HashSet thiếu hashCode, string interning, unboxing null NPE, catch unreachable subclass/cha + finally, AutoCloseable, PECS wildcard, thứ tự init static, mảng truyền tham chiếu, Collection<?> không add, key immutable trong HashMap. Hết đều đúng đáp án và giải thích, không lỗi kỹ thuật (API/flag bịa, cơ chế ngược, số liệu), không lỗi markup (không backtick/${ trong nội dung), không chữ nước ngoài lẫn vào (chỉ tiếng Việt + thuật ngữ Anh). Không chỉnh văn phong, không thêm/xoá mục. validate.js → OK, check-owned → OK, index-light.js đã tái sinh.
