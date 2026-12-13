# T3295R — Fact-check nội dung mới của T3295

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3295 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- qz-concurrency-105: option C cũ ("Ném RejectedExecutionException khi commonPool đầy do hàng đợi task blocking không giới hạn") chứa lỗi kỹ thuật — ForkJoinPool.commonPool() không ném RejectedExecutionException khi pool đầy, nó chỉ chờ/gàng hàng; rủi ro thực là worker starvation. Đã revert về "Ném RejectedExecutionException".
- Các change còn lại trong diff (virtual thread, LongAdder, volatile) chỉ là văn phong/độ dài, không sai kỹ thuật → không sửa.