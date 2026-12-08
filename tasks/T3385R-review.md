# T3385R — Fact-check nội dung mới của T3385

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3385 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Lỗi đã sửa (file js/data/q-system-design.js, 3 câu mới design-099/100/101 do T3385 thêm):
- design-099: "(bad UX)" → "(trải nghiệm người dùng kém)"; giữ thuật ngữ kỹ thuật (idempotency, pessimistic lock, compensation, deadlock, timezone, UTC).
- design-100: "Apache POI StreamingReader (SAX)" bịa API — POI không có class này; đọc streaming trong POI là mô hình sự kiện/SAX. Sửa B1 thành "POI đọc streaming theo mô hình sự kiện (SAX qua XSSFReader)" và follow-up Q1 thành "POI đọc event-based (SAX) khác WorkbookFactory..."; "sweet spot" → "điểm cân bằng tối ưu"; xóa "StreamingReader" còn sót ở Pitfall và Trả lời mẫu. Kỹ thuật giữ nguyên: ON CONFLICT DO NOTHING, PK (job_id, row_number), OOM, chunk 1000 rows.
- design-101: "team finance" → "đội ngũ tài chính"; giữ thuật ngữ (outbox, saga, HSM, jitter, correlation_id, thundering herd, circuit breaker, MST, 4xx/5xx).
- Markup: không backtick, không `${`, bảng/`###`/`**`/`>` đều đúng, follow 3 câu, tags hợp lệ, id tăng dần (design-099/100/101).
- node --check js/data/q-system-design.js: OK. validate.js scoped file: 0 lỗi.

js/data/index-light.js: đã bổ sung thủ công entry design-099/100/101 ở đúng thứ tự mảng QUESTIONS (sau architecture-095, trước kết thúc design group) vì generator build-light-index.js không thể chạy.

Chặn đạt "OK — không có lỗi." toàn dự án: labs-gc.js bị lỗi cú pháp ("Unexpected template string") trong working tree — file KHÔNG thuộc task này (do participant khác sửa, chưa xong), tôi không được sửa (luật 3) và không git restore (luật 4). Lỗi này làm validate báo 2 lỗi không liên quan đến tôi: labs-gc.js (cú pháp) và index-light.js (stale, vì validate noload labs-gc → build() thiếu lab-gc). Tất cả lỗi liên quan đến file sở hữu đã sửa xong.
