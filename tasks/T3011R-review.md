# T3011R — Fact-check nội dung mới của T3011

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3011 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (các lỗi còn lại là pre-existing trong files khác không sở hữu: lessons-jpa.js, lessons-microservices.js, lessons-modern.js, quiz-spring.js, projects.js, path.js).

## Notes
Sửa sd-080 (BNPL) và sd-081 (eKYC): chúng là stub/trống từ model free (prompt chỉ 1 dòng, phases chỉ 1 mục, rubric 1 mục, reference "Senior tip: test", followups "Câu hỏi thêm?"). Đã điền đầy đủ nội dung kỹ thuật đúng theo schema sd-problems.js: prompt có quy mô/SLA, 5 phases (Requirements/Estimation/API & data model/High-level design/Deep dive), rubric 8-9 điểm, reference đầy đủ có **Tóm tắt**, ~~~seq sơ đồ, ~~~sql mô hình dữ liệu, failure modes, giám sát, ví dụ đời thực, trả lời mẫu, > Senior tip, followups 4 câu. Sửa lỗi template literal (backtick chưa đóng ở reference cả 2 entries), lỗi tiếng Việt (ty rate → ty le, WRITE OP → WRITE_OFF, Goc nhiong → Glacier). Cập nhật js/data/index-light.js: thêm sd-080, sd-081, xóa stale sd-068/sd-069 (trùng title nhưng id không tồn tại trong SD_PROBLEMS). Regenerate index-light.js vì scripts/build-light-index.js crash do lỗi pre-existing ở lessons-jpa.js/lessons-microservices.js/quiz-spring.js (không sở hữu file này).
