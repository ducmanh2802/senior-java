# T3051R — Fact-check nội dung mới của T3051

Status: DONE
Agent: opencode
Owns: `js/data/q-soft.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3051 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thuật trong 4 câu hỏi mới (behavioral-093, behavioral-094, behavioral-095, behavioral-096). Toàn bộ thuật ngữ (DORA metrics, baseline, pilot, managing up, boilerplate, migration, guardrail, hallucination, provenance, critical path, delegation, spike, judgment, idempotent, N+1 query, runbook) đều đúng và được giải thích phù hợp. Số liệu minh hoạ đều ghi rõ là ví dụ giả định. Markup hợp lệ ({{}}, ###, -, >, bảng). Validate OK.
