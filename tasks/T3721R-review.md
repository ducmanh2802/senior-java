# T3721R — Fact-check nội dung mới của T3721

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3721 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. Các thay đổi trong git diff (kotlin-011, 013, 014, 015, 017, 018, 019, 020) đều là cải thiện độ chính xác kỹ thuật:
- kotlin-011: làm rõ service coi null là "không thay đổi" thay vì "không lưu gì"
- kotlin-013: Dispatchers.IO mặc định là 64 thread song song (hoặc bằng số core nếu lớn hơn), có system property kotlinx.coroutines.io.parallelism
- kotlin-014: thêm cách xử lý entity không có business key (hashCode ổn định theo class, equals chỉ đúng instance khi transient)
- kotlin-015: thêm lưu ý về không lộ exception message nội bộ, coi thêm mã lỗi là thay đổi contract
- kotlin-017: sửa metric buffer - Flow không có metric mặc định Micrometer, team tự thêm
- kotlin-018: sửa javaParameters - thiếu tên tham số trong bytecode chứ không phải bind null
- kotlin-019: thêm JEP 491 (JDK 24) bỏ pinning do synchronized
- kotlin-020: sửa ví dụ dashboard - bọc await bằng try/catch và ném tiếp CancellationException
validate.js: OK, check-owned: OK
