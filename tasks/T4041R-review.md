# T4041R — Fact-check nội dung mới của T4041

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4041 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (lỗi labs-thread-test.js là file khác không thuộc task này, chưa khai báo trong data-manifest.js — cần integrator xử lý).
check-owned: OK cho js/data/quiz-gaps.js.

## Notes
Không tìm thấy lỗi kiến thức trong 10 câu mới (qz-frontend-163 đến qz-frontend-172): reactivity ref/reactive, computed vs watch, key reset component, route param reuse, Axios 401 refresh loop, CORS credentials, forward:/index.html, destructuring reactive, writable computed, Bearer null — đều đúng kỹ thuật. Không có lỗi markup, không có chữ nước ngoài lẫn vào. Không sửa gì.
