# T3422R — Fact-check nội dung mới của T3422

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3422 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed banking-141, banking-142, banking-143, banking-144 (line 10134–10196).
- Kỹ thuật: 4 câu đều đúng (NAPAS reconciliation pipeline idempotent/checksum/match/auto-resolve/pending queue/maker-checker; state machine PENDING→QUERYING→RESOLVED/FAILED retry/backoff/escalate/hold; daily limit Redis Lua atomic counter + idempotency key + fallback + reconciliation; double-entry invariant SUM(debit)=SUM(credit) per currency + hash chain + alert/freeze). Không có API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ.
- Markup: hợp lệ (không backtick, không `${`, không HTML), các section `**Tom tat:**` / `### Ví dụ đời thực` / `### Trả lời mẫu khi phỏng vấn` / `> Senior tip:` đều có.
- Chữ nước ngoài: chỉ dùng thuật ngữ kỹ thuật tiếng Anh (per AGENTS.md), không lẫn từ vựng ngoài chuyên ngành.
- `node scripts/validate.js` → OK — không có lỗi.
- Cảnh báo đáp án ngắn (< 1500 ký tự) ở 4 câu nằm ngoài phạm vi task (chỉ sửa lỗi, không thêm nội dung/độ dài), không xử lý.
