# T4512R — Fact-check nội dung mới của T4512

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4512 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4512 trong `js/data/q-english.js` (english-091 → english-100): bổ sung phần "Trả lời mẫu khi phỏng vấn" / "Ví dụ đời thực" / "> Senior tip:" và đổi heading "Sample spoken answer (150-250 words)" sang "Trả lời mẫu khi phỏng vấn" ở english-098/099/100.

Không có lỗi kiến thức (idempotency key + unique constraint, transactional outbox, at-least-once + dedup + reconcile, HTTP idempotency GET/POST, expand-and-contract, feature flag/canary, eventual vs strong consistency, cache invalidation/TTL/stampede — đúng ngữ cảnh Java 17/Spring/Kafka), không lỗi markup, không ký tự Trung/Nhật/Hàn lẫn vào.

`node --check js/data/q-english.js` OK; `node scripts/validate.js q-english.js` không báo lỗi file này; `node scripts/check-owned.js tasks/T4512R-review.md` → `check-owned: OK (js/data/q-english.js)`.

Lưu ý: `validate.js` toàn kho báo `index-light.js`/`related-index.js` stale và `q-api.js` lỗi cú pháp — do tệp KHÔNG sở hữu (`q-api.js`, `index-light.js`…) chưa đồng bộ trong worktree, không do task này và không được sửa theo quy tắc 3.
