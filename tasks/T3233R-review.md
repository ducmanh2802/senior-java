# T3233R — Fact-check nội dung mới của T3233

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-4.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3233 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi kỹ thuật sau trong js/data/quiz-cca-4.js:

1. **qz-ccat-005**: Xoá tham chiếu model ảo "Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2" và sửa sai lệch về tool_choice any/tool bị từ chối 400 (cả hai là tham số hợp lệ trong Anthropic API).

2. **qz-ccat-006**: Xoá tham chiếu model ảo "Opus 5.5/Sonnet 5.5/Fable 5.1+" và sửa sai lệch về tool_choice any/tool bị từ chối 400.

3. **qz-ccat-007**: Sửa sai lệch "any/tool là kiểu ép gọi bị model hiện hành từ chối (400)".

4. **qz-ccat-008**: Xoá tham chiếu model ảo "Opus 5.5/Sonnet 5.5/Fable 5.1+" và sửa sai lệch về tool_choice any/tool bị từ chối 400.

5. **qz-ccat-009**: Sửa sai lệch "temperature bị từ chối 400 trên Opus 5.5/Sonnet 5.5/Fable 5.2" — temperature là tham số sampling hợp lệ.

6. **qz-ccat-031**: Sửa sai lệch "temperature bị từ chối (400)" — temperature là tham số hợp lệ.

7. **qz-ccat-051**: Thay thế toàn bộ câu hỏi và đáp án do tham số `disable_parallel_tool_use` không tồn tại trong Anthropic API. Sửa đúng: executor chịu trách nhiệm chạy tuần tự khi có phụ thuộc, không phụ thuộc tool_choice. Cũng xoá sai lệch về any/tool và temperature bị từ chối 400.
