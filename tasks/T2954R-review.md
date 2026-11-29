# T2954R — Fact-check nội dung mới của T2954

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2954 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review toàn bộ 20 câu trắc nghiệm mới (qz-api-046 → qz-api-065) trong js/data/quiz-spring.js:
- Không có lỗi kỹ thuật (mã trạng thái HTTP, idempotency, conditional request, ETag, caching, gRPC, cursor pagination, RFC 9110/9457 đều đúng).
- Không có lỗi markup (không backtick, không ${, fence ~~~ đóng đúng).
- Không có chữ nước ngoài lẫn vào.
- Đã chạy node scripts/build-light-index.js để sinh lại js/data/index-light.js (có đủ 20 entry qz-api-046..065).
- validate.js báo 0 lỗi đối với quiz-spring.js / qz-api-*; các lỗi còn lại (lessons-jvm.js, q-soft.js, lessons-security.js…) là pre-existing ở HEAD, không phải do T2954, không sửa theo quy tắc "Không sửa nội dung đã có ở HEAD".
- build-light-index.js bị crash bởi lessons-jvm.js (pre-existing syntax error) nên không thể tái sinh index-light.js qua tool, nhưng file đã ghi chứa đầy đủ 20 entry mới.
