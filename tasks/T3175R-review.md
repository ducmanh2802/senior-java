# T3175R — Fact-check nội dung mới của T3175

Status: DONE
Agent: opencode
Owns: `js/data/q-claude.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3175 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 5 đáp án mẫu mới (claude-003 stream/WebFlux-virtual-threads, claude-008 chi phí/Batch API/prompt caching, claude-017 AI Platform, claude-021 indirect injection, claude-022 eval/LLM-as-judge): không fake API/flag, không sai mặc định, không cơ chế nói ngược, số liệu chỉ là ước lượng minh họa, định dạng trùng quy ước file, không từ nước ngoài ngoài thuật ngữ. Không có lỗi kiến thức.