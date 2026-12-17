# T3974R — Fact-check nội dung mới của T3974

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3974 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lând vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (cho file sở hữu). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review toàn bộ diff mới của T3974 trong `js/data/q-scenario.js` (86 dòng diff; scenario-011 → scenario-018: phần mẫu, follow-up, pitfall, senior tip). Kết luận: **không có lỗi kiến thức** (S3 multipart part checksum/ListParts chính xác; ShedLock lockAtMostFor chính xác; HPA minReplicas phải lên lịch qua CronJob/KEDA đã được ghi rõ; Stripe Idempotency-Key đúng, bỏ nhãn MoMo unverified). Không lỗi markup (không backtick, `${` trong template literal mới). Chữ nước ngoài đã khử: `trình browser` → `trình duyệt`; sửa đánh máy: `menu với leak` → `một leak`, `giúp lần theo object` → `giúp nhận diện object`. Không can thiệp nội dung đã có ở HEAD, không thêm/xoá câu hỏi.
`node scripts/check-owned.js tasks/T3974R-review.md` → `check-owned: OK (js/data/q-scenario.js)`.
`node scripts/validate.js`: lỗi còn lại chỉ ở file của agent khác (`q-remote.js` ký tự lạ/cú pháp, `upwork` related không tồn tại, index cũ do agent khác thêm câu hỏi) — không liên quan `q-scenario.js`, luật AGENTS.md cấm sửa file của người khác nên không chỉnh.
