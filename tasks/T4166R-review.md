# T4166R — Fact-check nội dung mới của T4166

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4166 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- ai-007: mục `### Ví dụ đời thực` mới đúng kỹ thuật — token/p95/chi phí, prompt caching, model routing, RAG top-3; số liệu minh hoạ nhất quán (prompt ~4000 token + lịch sử 10 tin nhắn → ~12000 input, 1000 output). Không có lỗi, không sửa.
- ai-008: mục mới đúng cơ chế indirect prompt injection qua email/RAG, human-in-the-loop, idempotency, audit log; không có lỗi, không sửa.
- ai-010: mục mới đúng cơ chế đổi embedding model mà không re-index, vector giữa hai model không so sánh trực tiếp, HNSW M/ef_search hợp lý; không có lỗi, không sửa.

`git diff HEAD -- js/data/q-ai.js` chỉ có 6 dòng thêm (3 heading + 3 đoạn) của ai-007/008/010. `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T4166R-review.md` → check-owned: OK. Không thay đổi nội dung q-ai.js.
