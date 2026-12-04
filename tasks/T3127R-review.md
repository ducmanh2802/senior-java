# T3127R — Fact-check nội dung mới của T3127

Status: DONE
Agent: opencode
Owns: `js/data/lessons-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3127 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 bài học mới (lesson-microservices-041, lesson-microservices-042):

**lesson-microservices-041 (Circuit Breaker):**
- Sửa body: "ngưỡng 50% lỗi" → "ngưỡng 5 lỗi trong 10 giây" (khớp implementation dùng absolute count threshold)
- Sửa Senior tip: "failure rate phần trăm (ví dụ 50%)" → "ngưỡng số lỗi tuyệt đối (ví dụ 5 lỗi)" (khớp implementation)
- Sửa test case 6 comment: "Cua sindow cua loi het han" → "Cửa sổ lỗi hết hạn"

**lesson-microservices-042 (Idempotency Key):**
- Sửa body: "Store là Redis" → "Store trong bài tập dùng ConcurrentHashMap (giản lược in-memory); production thường dùng Redis..." (khớp exercise)
- Sửa reference implementation claim(): dùng putIfAbsent/replace cho atomic claim, tránh race condition check-then-act mà body cảnh báo
- Thêm transition CLAIMED → IN_FLIGHT cho winner (implementation trước chỉ dùng CLAIMED/COMPLETED)
- Thêm kiểm tra payloadHash mismatch (reject khi payload khác)
- Sửa complete(): chỉ cho phép từ CLAIMED/IN_FLIGHT, không cho từ COMPLETED
- Sửa hints và explain khớp implementation mới
