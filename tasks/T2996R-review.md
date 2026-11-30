# T2996R — Fact-check nội dung mới của T2996

Status: DONE
Agent: opencode
Owns: `js/data/lessons-testing.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2996 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check nội dung MỚI của T2996 (lesson-testing-021, lesson-testing-022). Sửa 1 lỗi kiến thức:

- **lesson-testing-021** — bảng "So sánh spy, mock và stub": dòng Stub, cột "Thực thi thật" sửa từ `Có (trả giá trị cố định)` → `Không (trả giá trị cố định)`. Stub trả giá trị cố định và KHÔNG chạy method thật, nên "Có" mâu thuẫn với chính phần trong ngoặc. Các phần còn lại (spy ghi tham số, verify theo hợp đồng, code RecordingNotifier/OrderService, test, check) đúng.
- **lesson-testing-022** — không có lỗi kiến thức. `Clock.fixed(Instant, ZoneId)`, `LocalDate.now(clock.withZone(ZONE))`, `ChronoUnit.DAYS.between(dueDate, today)` + `Math.max(0, …)`, timezone Asia/Ho_Chi_Minh và các mốc biên tháng (31/03→01/04, 30/04→01/05, đúng ngày hạn = 0) đều chính xác; 4 test case khớp với logic.

Kiểm chứng:
- `node --check js/data/lessons-testing.js` → SYNTAX OK.
- `node scripts/test-lessons.js`: lesson-testing-021 và 022 PASS (reference pass hết, starter biên dịch được và không pass hết). 23 lỗi còn lại đều thuộc bài của agent khác (aws/modern/security…), không phải file này.
- `node scripts/validate.js`: KHÔNG có lỗi nào thuộc lesson-testing-021/022 (đã lọc). Lưu ý validate TOÀN CỤC chưa OK do file của agent khác đang sửa dở: `js/data/q-java.js:15133` lỗi cú pháp "Unexpected identifier 'tắt'" (nội dung PaymentResult thêm ở working tree, HEAD ngắn hơn dòng 15130 — không thuộc task này), cùng các lỗi "related/path … không tồn tại" có sẵn ở lessons-microservices/db/architecture/testing-017,019 và path.js. Ngoài phạm vi (task chỉ sở hữu `js/data/lessons-testing.js`).
