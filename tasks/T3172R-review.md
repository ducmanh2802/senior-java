# T3172R — Fact-check nội dung mới của T3172

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3172 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Lỗi đã sửa (banking-132, id duy nhất bị thay đổi trong file này):
- "khách khiếu nại 80 cases" → "80 trường hợp" — từ tiếng Anh không phải thuật ngữ kỹ thuật lẫn vào văn tiếng Việt.
- Code ví dụ CutoffMetrics: `Counter pendingGauge = Gauge.builder(...)` sai kiểu (Gauge.builder trả về Gauge) → `Gauge pendingGauge`; `CutoffMetrics::getPending` tham chiếu phương thức chưa tồn tại (code mẫu không biên dịch được) → bổ sung field `AtomicLong pending` và phương thức `getPending()`.
Markup đã kiểm tra: không có backtick / `${` trong template literal, fence `~~~java` cân bằng, `{{...}}` không chứa `{}`/`}`, không thẻ HTML thô; đáp án > 1500 ký tự, đủ mục bắt buộc (Tóm tắt, lỗi hay gặp, ví dụ đời thực, trả lời mẫu, Senior tip).
`node --check js/data/q-banking.js` → SYNTAX_OK.
validate.js: không có lỗi nào thuộc `q-banking.js`/`banking-132`. LỖI còn lại (`labs-incident.js` cú pháp ở dòng 9068 → `build-light-index.js` ném exception → `index-light.js` báo "đã cũ") tồn tại trước khi bắt đầu và nằm trong file không thuộc quyền sở hữu của task này (AGENTS.md mục 3), nên không tự sửa; validate.js không thể in OK hoàn toàn mà không sửa `labs-incident.js`.
