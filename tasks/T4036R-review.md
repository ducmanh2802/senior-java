# T4036R — Fact-check nội dung mới của T4036

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4036 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Không có lỗi kỹ thuật, markup, hoặc chữ nước ngoài trong các câu hỏi mới (modern-028 đến modern-046, collections-031 đến collections-039, core-035 đến core-043).
- Validate chỉ báo lỗi `labs-thread-test.js` chưa khai báo trong data-manifest.js — lỗi có sẵn từ trước, không liên quan đến q-java.js.
- Hai trường `seen` còn lại ở collections-003 và modern-001 là câu hỏi cũ không bị T4036 sửa.
- Không có bài học mới trong T4036 nên không cần chạy test-lessons.js.
