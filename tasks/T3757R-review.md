# T3757R — Fact-check nội dung mới của T3757

Status: DONE
Agent: opencode
Owns: `js/data/quiz-spring.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3757 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã fact-check toàn bộ nội dung mới của T3757 (qz-api-106 → qz-api-115 trong `js/data/quiz-spring.js`, đối chiếu `git diff HEAD`): không có lỗi kỹ thuật, lỗi markup hay chữ nước ngoài lẫn vào — không sửa gì trong file. Cụ thể các điểm đã kiểm: 202 + Location/polling cho tác vụ dài (106); idempotent PUT/DELETE, POST/PATCH không được đảm bảo (107); ETag + If-Match sai → 412 (108); max-age hết hạn → If-None-Match → 304 không body (109); no-store cho dữ liệu nhạy cảm, phân biệt no-cache/must-revalidate (110); gRPC trên HTTP/2 + Protobuf/.proto, trình duyệt cần gRPC-Web/gateway (111); ProblemDetail RFC 7807/9457 gồm status/type/title/detail/instance, `type` không bắt buộc truy cập (112); phân biệt 400 cú pháp / 422 ngữ nghĩa / 409 xung đột trạng thái (113); 204 No Content cho DELETE (114); Accept không hỗ trợ → 406 (phân biệt 415 của Content-Type request) (115). Đáp án/vị trí đúng và nhất quán quy ước 400/422/409 đã có trong ngân hàng.
Kiểm tra: `node --check js/data/quiz-spring.js` OK; `node scripts/check-owned.js tasks/T3757R-review.md` → `check-owned: OK`. `node scripts/validate.js` trên worktree dùng chung vẫn báo duy nhất lỗi `index-light.js` cũ (file ngoài phạm vi sở hữu của task này, do dữ liệu của agent khác trong cùng worktree thay đổi sau lần sinh index gần nhất) — integrator chạy lại `node scripts/build-light-index.js` khi tích hợp.
