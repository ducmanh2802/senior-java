# T4056R — Fact-check nội dung mới của T4056

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4056 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (không lỗi thuộc js/data/q-ai.js; một lỗi pre-existing về labs-thread-test.js không phải file sở hữu, không sửa). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review 3 câu mới của T4056 trong js/data/q-ai.js (ai-187 lead: đánh giá RAG golden set / recall@k / faithfulness / citation precision; ai-188 senior: phòng vệ prompt injection gián tiếp qua tài liệu truy xuất; ai-189 senior: kiểm soát chi phí LLM theo team, router mô hình nhỏ, cache có khoá quyền, cảnh báo bất thường). Không tìm thấy lỗi kỹ thuật (API bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không có backtick/`${` trong đáp án, ~~~seq và ~~~java parse được. Không chỉnh văn phong/dộ dài theo yêu cầu review. Ghi Notes: không có lỗi.
