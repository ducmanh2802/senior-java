# T3094R — Fact-check nội dung mới của T3094

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3094 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không có lỗi kiến thức. Nội dung mới (qz-behavioral-050 → 059) là câu hỏi hành vi/soft-skill, đã kiểm tra từng mục:
- qz-050 phỏng vấn có cấu trúc, qz-051 review-up + OutOfMemoryError khi load bảng lớn, qz-052 characterization test/safety net, qz-053 hotfix + rollback + configuration drift, qz-054 on-call ack/triage/escalate/golden hour, qz-055 thu thập log production, qz-056 estimate vs commitment + buffer, qz-057 convention đặt tên/maintainability, qz-058 log plain text + need-to-know, qz-059 hẹn analyst xác nhận nghiệp vụ — tất cả đều đúng, không có API/flag bịa, không có số liệu vô căn cứ.
- Markup hợp lệ (không backtick, không `${`), không lẫn chữ nước ngoài, các câu multi có answer tăng dần và `(Chọn 2)` khớp.
- `node --check js/data/quiz-gaps.js` → OK. `node scripts/validate.js`: file của tôi không báo lỗi (behavioral 96 câu / 59 trắc nghiệm hợp lệ). Các lỗi còn lại trong validate (devops-* không tồn tại, index-light.js cũ) thuộc file của task khác (q-devops.js, index-light.js) — không sở hữu, không sửa theo luật 3 AGENTS.md.
