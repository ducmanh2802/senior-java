# T4144R — Fact-check nội dung mới của T4144

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4144 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review nội dung mới của T4144 trong `js/data/lessons-microservices.js`: `git diff HEAD` chỉ thêm 2 bài ở cuối file, không sửa nội dung nào có ở HEAD, không thêm/xoá mục.

- **lesson-microservices-053** (circuit breaker nhiều thread, một probe trong HALF_OPEN, sliding window, FakeClock): kỹ thuật đúng. Mọi thay đổi state/`openedAt`/cửa sổ/`probes` nằm trong `synchronized`; `probes = 1` được đặt TRƯỚC khi gọi action rồi nhả kho; action gọi ngoài khoá; probe xong mới đóng/mở mạch và xóa cửa sổ; rejection do breaker mở không vào cửa sổ; `minCalls` + prune theo thời gian; `state()` tự OPEN→HALF_OPEN khi hết timeout. Đúng thiết kế và khớp test 18/18. Không có lỗi API/flag/mặc định/cơ chế nói ngược.
- **lesson-microservices-054** (saga 3 bước, compensation UNDO/FORWARD, idempotency, COMPENSATION_FAILED): kỹ thuật đúng. UNDO = `releaseStock`/`cancelShipment`, FORWARD = `sendCancellationEmail` (không huỷ email); chỉ compensate bước đã trong `completed`; thứ tự ngược; `compensated` đánh dấu TRƯỚC khi gọi nên retry không gọi gateway hai lần; compensation lỗi vẫn bù các bước độc lập và ra `COMPENSATION_FAILED`. Đúng và khớp test 6/6. `related` (`microservices-008`, `049`, `051`) đều tồn tại trong ngân hàng. Không có lỗi kỹ thuật.

Không có lỗi kiến thức, lỗi markup, hay chữ nước ngoài (Trung/Nhật/Hàn) cần sửa; không thay đổi nội dung.
Ghi chú thêm (không sửa, ngoài phạm vi fact-check): 8 câu `check` của 053/054 hiện đều `answer: 1` — lỗi phân bố đáp án, không phải lỗi kiến thức.

Verify:
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4144R-review.md` → `check-owned: OK (js/data/lessons-microservices.js)`
- `node scripts/test-lessons.js lesson-microservices-053` → `Lesson exercises OK: 1/1` (RESULT 18/18)
- `node scripts/test-lessons.js lesson-microservices-054` → `Lesson exercises OK: 1/1` (RESULT 6/6)
- `node scripts/test-lessons.js` toàn bộ: 729/731. 2 lỗi `lesson-jpa-041#1/#2` (COMPILE ERROR) nằm ở `js/data/lessons-jpa.js` (reference chứa literal `\n`), bài mới chưa ở HEAD và do agent khác sở hữu; không sửa theo AGENTS.md mục 3. Hai bài của tôi pass độc lập như trên.
