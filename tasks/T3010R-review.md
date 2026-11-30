# T3010R — Fact-check nội dung mới của T3010

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3010 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 3 câu mới của T3010 trong js/data/q-microservices.js: microservices-141 (BFF confidential client / PKCE / token custody), microservices-142 (Istio traffic mirroring + fault injection), microservices-143 (OpenTelemetry sampling nhất quán + baggage qua Kafka).
- Không tìm thấy lỗi kiến thức (API bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup, không ký tự lạ. validate.js q-microservices.js sạch.
- Không thể chạy node scripts/build-light-index.js và validate.js toàn bộ tới OK: lessons-jpa.js (lesson-jpa-029) và sd-problems.js bị lỗi cú pháp trước đây trong working tree, không do task này sở hữu → build-light-index crash, index-light.js chưa tái sinh. Cần integrator xử lý 2 file trên.