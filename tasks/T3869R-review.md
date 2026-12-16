# T3869R — Fact-check nội dung mới của T3869

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3869 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
không có lỗi. Đã kiểm tra 10 câu trắc nghiệm mới (qz-devops-236..245):
- Kiến thức kỹ thuật đúng (BuildKit cache mount, actions/cache restore-keys, Helm hook, Prometheus cardinality, canary vs feature flag, KEDA SQS scale-to-zero, cert-manager, OpenTelemetry trace context, Argo Rollouts AnalysisTemplate, NetworkPolicy default deny).
- Markup hợp lệ: không có backtick, không có `${`, `{{...}}` đúng chuẩn.
- Multi-select (238, 239, 245) có `(Chọn 2)` trong q, answer indices đúng và tăng dần.
- Level distribution hợp lý: mid 3, senior 6, lead 1.
- `node scripts/build-light-index.js` đã chạy, `node scripts/validate.js` → OK, `node scripts/check-owned.js` → OK.
