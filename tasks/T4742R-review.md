# T4742R — Fact-check nội dung mới của T4742

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4742 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- core-153: không có lỗi kiến thức/markup; giữ nguyên.
- core-154: sửa 2 lỗi: (1) "môn encargado" là từ Tây lẫn vào → "người quản lý"; (2) CountDownLatch không bao giờ âm: countDown() khi đã 0 không giảm và không báo lỗi, await() trả ngay — thay cho câu "dem co the am".
- core-155: sửa API bịa: không có `AtomicDouble` trong java.util.concurrent.atomic; thay bằng `AtomicLong` cho long, `DoubleAccumulator`/`DoubleAdder` (hoặc `synchronized`) cho double; sửa câu 64-bit cho đúng (chỉ long/double không volatile trên JVM 32 bit mới có thể bị chia nửa).
- Kiểm tra: `node --check js/data/q-java.js` OK; `node scripts/check-owned.js tasks/T4742R-review.md` → `check-owned: OK (js/data/q-java.js)`; `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.`
- Chỉ sửa `js/data/q-java.js` (3 câu mới core-153/154/155); không sửa nội dung ở HEAD, không thêm/xoá mục, không commit.
