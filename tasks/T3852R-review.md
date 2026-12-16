# T3852R — Fact-check nội dung mới của T3852

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3852 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ phần mới của T3852 trong `js/data/q-system-design.js` (13 hunk). Đã sửa các lỗi kỹ thuật/markup sau (chỉ trong phần mới, không đụng nội dung HEAD):

- `design-071`: sơ đồ seq mới ghi `SET NX EX 5s (distributed lock)` ở Redis, lệch với thân bài (hold TTL 5 phút lưu ở cả DB `held_until` và Redis backup) → sửa thành `SET hold NX EX 300 (5 phút)`. Đồng thời bước confirm `SELECT FOR UPDATE, check hold, INSERT ...` dài 71 ký tự (> 60 theo AGENTS.md mục 5) → tách thành 2 bước ngắn.
- `design-080`: bước seq confirm tương tự dài 71 ký tự → tách thành 2 bước `SELECT FOR UPDATE, check hold` và `INSERT appointment, UPDATE BOOKED`.
- `design-081`: seq mới cho `Worker --> Client: WebSocket progress` — worker nền không giữ kết nối WebSocket tới client → sửa thành `Worker -> API: progress update` rồi `API --> Client: WebSocket progress`.
- `design-082`: bảng trade-off mới ghi Outbox là "Strong (at-least-once)" và Saga là "Strong" — sai bản chất: outbox đảm bảo không mất event trong cùng transaction nhưng giao tới bên ngoài là eventual/at-least-once; saga là eventual + compensation → sửa cột Consistency thành `Eventual, at-least-once (không mất event)` và `Eventual + compensation`. (Bảng tương tự ở nội dung HEAD của câu khác giữ nguyên theo luật không sửa HEAD.)
- `design-083`: hai bước seq mới dài 96 và 79 ký tự (> 60) → rút gọn thành `UPDATE BOOKED WHERE HELD, chưa hết hạn, version=?` và `0 rows? SELECT slot BOOKED by patient`, giữ nguyên logic idempotent.

Phần còn lại của T3852 không có lỗi kiến thức: fence `~~~lua` ở design-061 hợp lệ (đã có ở HEAD tại q-api.js/q-system-design.js:9115, renderer xử lý mọi lang trừ seq/flow); các câu nối thêm vào "Trả lời mẫu" của design-061/062/063/064/065/072/073 đúng kỹ thuật (Lua nguyên tử + TTL, update cache sau commit + reconcile, WebSocket/SSE/polling, `_id = txn_id` trong Elasticsearch, human review + SHAP + model drift, checkpoint/SAX); tham chiếu `design-074` (bác sĩ nghỉ đột xuất) và `design-076` (schema hoá đơn thuế thay đổi) đúng chủ đề.

Nghiệm thu: `node scripts/validate.js` → `OK — không có lỗi.` (3 cảnh báo path/related-index/search-index có sẵn từ thay đổi khác trong worktree, không thuộc file này); `node scripts/check-owned.js tasks/T3852R-review.md` → `check-owned: OK`. Không chạy test-lessons vì task không thêm/sửa bài học. Không git commit.
