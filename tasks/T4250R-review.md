# T4250R — Fact-check nội dung mới của T4250

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4250 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| devops-011 | không lỗi | — |
| devops-012 | không lỗi | — |
| devops-013 | Sai: "load balancer AWS ALB phía trước có retry mặc định trên lỗi 5xx/timeout" — ALB chỉ gửi request một lần, không tự retry; và "ALB retry policy" không phải cấu hình retry có sẵn của ALB | Đã sửa: Nguyên nhân gốc nêu rõ ALB không retry và phải tìm retry ở client/SDK/tầng proxy; Cách xử lý đổi thành "siết retry ở client/SDK/tầng proxy" |
| devops-014 | không lỗi | — |
| devops-015 | không lỗi | — |
| devops-016 | không lỗi | — (đã kiểm: Spring Boot không auto-config Kafka health indicator, đúng như nội dung) |
| devops-017 | không lỗi | — (bản đã sửa của T4250: bỏ "Boot 3.4 bật graceful mặc định" là đúng) |
| devops-018 | không lỗi | — |
| devops-019 | không lỗi | — |
| devops-020 | Sai: seq trộn tag và digest ("đẩy image digest sha256:..." và "promote đúng digest abc123" — abc123 là commit SHA/tag, không phải digest) | Đã sửa: "đẩy image tag abc123" và "promote đúng digest đã đẩy" |

Chạy: `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4250R-review.md` → `check-owned: OK`.
