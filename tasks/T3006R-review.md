# T3006R — Fact-check nội dung mới của T3006

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3006 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 câu MỚI (concurrency-105/106/107). Sửa lỗi kỹ thuật + chữ nước ngoài lẫn vào:

- **concurrency-105**:
  - Sai trạng thái ScopedValue: "JDK 21+ (preview), JDK 22+ (chuẩn)" → sửa thành "JDK 21–24 (preview), JDK 25 (chính thức qua JEP 506)" cho khớp chuẩn Java 25 (ScopedValue Final qua JEP 506; KHÔNG chuẩn hoá ở JDK 22).
  - API bịa trong mã mẫu: `ContextPropagation.builder().add(MDC::getCopyOfThreadContextMap)` (không tồn tại method `getCopyOfThreadContextMap`, sai kiểu `ThreadContextAccessor`) → thay bằng copy MDC thủ công đúng: `MDC.getCopyOfContextMap()` + `MDC.setContextMap()` + `MDC.clear()` trong finally.
- **concurrency-106**:
  - "equipe" (2 chỗ) → "team".
  - "fallbackrate" → "tỷ lệ fallback".
- **concurrency-107**:
  - "kéo hela toàn bộ service" → "kéo sập toàn bộ service".
  - "tàu vẫn doveo" → "tàu vẫn nổi".
  - "fallbackrate" → "tỷ lệ fallback".
  - "gọi thử một requests" → "gọi thử một request".
  - "đáo lại thành pool chung" → "biến lại thành pool chung".

Không sửa nội dung đã có ở HEAD (còn 1 "équipe" ở dòng ~13667 là nội dung cũ, không thuộc 3 câu mới — giữ nguyên theo luật).

Nghiệm thu: `node --check js/data/q-concurrency-jvm.js` OK; đã chạy `node scripts/build-light-index.js`. `node scripts/validate.js` KHÔNG in OK vì còn lỗi ở file KHÁC không thuộc task này: `lessons-modern.js` (8 lỗi: tiêu đề ### thụt đầu dòng, ký tự lạ "晋升", body < 2500 ký tự — thuộc task lessons-modern T2982/T2980). Theo luật 3, không tự sửa file người khác. File sở hữu `q-concurrency-jvm.js` KHÔNG có lỗi nào trong validate.
