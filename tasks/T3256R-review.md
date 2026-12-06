# T3256R — Fact-check nội dung mới của T3256

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ccdv-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3256 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới của T3256 (diff so với HEAD). Các thay đổi chỉ là mở rộng văn bản (đáp án dài hơn, bổ sung mục "Vì sao các phương án còn lại sai" và "Mẹo senior") — nội dung kỹ thuật của Claude Messages API (tool_result gửi trong request user mới, is_error: true, tool_choice {"type":"tool","name"}, cache TTL ~5 phút, ảnh 5 MB/20 MP, Batch JSONL, citations delta, counting tokens qua /v1/count_tokens…) đều chính xác. Không có lỗi markup (không backtick/`${` trong template literal), không số liệu vô căn cứ, không thuật ngữ nước ngoài lẫn vào. Đã chạy `node --check` và `node scripts/validate.js` → OK — không có lỗi. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.
