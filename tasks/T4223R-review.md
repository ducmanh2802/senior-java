# T4223R — Fact-check nội dung mới của T4223

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4223 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa (của T4223, file js/data/q-devops.js):
- devops-309: Argo Rollouts `analysis.args` dùng `valueFrom: spec: replicas: 3` (API không tồn tại) → đổi thành `value: "3"`.
- devops-310: mẫu `ConfigValidator` gọi `env.getProperty()` nhưng chưa khai báo `env` → bổ sung trường `Environment env` qua constructor và import `jakarta.sql.DataSource`, `org.springframework.core.env.Environment` (Java 17 / Spring Boot 3.x Jakarta).

Nội dung còn lại của 3 câu hỏi mới (devops-308, 309, 310) đã review: markup `~~~`/`###`/bảng đúng, không backtick/`${` trong template literal, thuật ngữ kỹ thuật giữ tiếng Anh, số liệu trong ví dụ được trình diễn là minh họa chứ không khẳng định fact, không sai kiến thức (Kubernetes probe/lifecycle/graceful shutdown, Argo Rollouts canary, ESO/Vault/HikariCP). Không chỉnh văn phong, độ dài, bố cục, không thêm nội dung.
node scripts/validate.js → OK. node scripts/check-owned.js → OK.
