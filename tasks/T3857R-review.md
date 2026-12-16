# T3857R — Fact-check nội dung mới của T3857

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3857 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

qz-api-117: sửa lỗi kỹ thuật — đáp án giải thích sai khi khẳng định "weak ETag được phép dùng cho If-None-Match và If-Match; nếu khớp thì trả 304". Theo RFC 9110, If-Match yêu cầu strong comparison, nên weak ETag coi như không khớp (trả 412 khi ghi); chỉ If-None-Match (GET/HEAD) cho phép weak ETag khớp → 304. Đã bỏ "và If-Match", bổ sung ghi chú so sánh strict.

Các câu qz-api-116, 118–125: kiểm tra kỹ thuật theo RFC 9110/9457/8288 (202 Accepted, ETag strong/weak, Vary, Accept q-value, 307/308, ProblemDetail extension, Link header, webhook idempotency, Retry-After, versioning) — không có lỗi kiến thức, markup (backtick/`${`/~~~ fence) và định dạng quiz (id qz-api-NNN, topic 'api' tồn tại trong topics.js, level ngay sau topic, multi answer tăng dần, kèm "(Chọn 2)") đều OK.

Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD. index-light.js đã tái sinh bởi build-light-index.js.

Lỗi validate còn lại (q-microservices.js trùng id, lessons-microservices.js flow/syntax, path.js/related-index.js/search-index.js cũ) nằm ở file của agent khác, không được phép sửa theo AGENTS.md mục 3 — quiz-spring.js không góp phần lỗi nào (check-owned: OK).
