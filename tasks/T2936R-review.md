# T2936R — Fact-check nội dung mới của T2936

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2936 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- **qz-collections-054**: Sửa lỗi kỹ thuật nghiêm trọng — đáp án gốc `[0, 2]` đánh dấu "Duyệt tuần tự toàn bộ phần tử" là đúng, nhưng phần giải thích lại nói "LinkedList chậm hơn ArrayList do pointer chasing". Đã chuyển sang câu hỏi đơn (bỏ `multi: true`), đáp án đúng chỉ còn `0` ("Chèn/xóa ở đầu danh sách với tần suất cao"), cập nhật câu hỏi và giải thích cho phù hợp.
- Các câu hỏi còn lại (qz-collections-052, 053, 055, 056, 057, 058, 059, 060, 061): kiểm tra kỹ thuật đúng, markup hợp lệ, không có từ ngữ nước ngoài lẫn vào.
