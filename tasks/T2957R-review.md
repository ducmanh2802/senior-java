# T2957R — Fact-check nội dung mới của T2957

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2957 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- design-086: Sửa "walk-in" trong câu hỏi thành "khách vãng lai (walk-in)" để phù hợp tiếng Việt; sửa "nurse/coordinator" trong đáp án thành "y tá/điều phối viên".
- design-087: Không có lỗi kỹ thuật, markup hợp lệ, thuật ngữ tiếng Anh được giữ nguyên theo quy ước.
- design-088: Không có lỗi kỹ thuật, markup hợp lệ, thuật ngữ tiếng Anh được giữ nguyên theo quy ước.
- Tất cả 3 câu hỏi mới pass validation. Các lỗi khác trong output validate là pre-existing ở file khác (lessons-security.js, q-soft.js, lessons-jvm.js...), không thuộc phạm vi task này.
