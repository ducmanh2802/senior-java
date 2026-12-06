# T3232R — Fact-check nội dung mới của T3232

Status: DONE
Agent: opencode
Owns: `js/data/quiz-cca-3.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3232 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức. Đã fact-check toàn bộ nội dung MỚI của T3232 (các mục qz-ccap-034 → qz-ccap-055): mô tả Claude API đều đúng kỹ thuật — stop_sequences (chuỗi stop không xuất hiện trong output), top_p/nucleus sampling, tool use + input schema + tool_choice=required, prompt caching (TTL 5 phút, gia hạn khi dùng, precache prefix phải khớp), extended thinking + thinking budget (Claude 3.7+), context window ~200K (Claude 3 family), phân tách system/user chống prompt injection, MCP (Model Context Protocol, chuẩn mở, client-server), Message Batches API (bất đồng bộ, rẻ hơn), vision (ảnh tính token vào context window), rate limit RPM/TPM + retry backoff. Không có ký tự lạ / chữ nước ngoài lẫn vào. Không sửa gì (không có lỗi để sửa).

`node --check js/data/quiz-cca-3.js` → OK. `node scripts/validate.js` báo lỗi ở các file KHÁC không thuộc task này (quiz-ccap-2.js: ký tự lạ "규모"; lessons-nextjs.js: bài track frontend đặt sai file) — đây là lỗi có sẵn trong worktree do agent khác, KHÔNG phải từ file của task (quiz-cca-3.js sạch, không lỗi). `bash scripts/verify-staged.sh HEAD` → OK xác nhận HEAD không có lỗi; các lỗi trên đến từ thay đổi chưa commit của agent khác.
