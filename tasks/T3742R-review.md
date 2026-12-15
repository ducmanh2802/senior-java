# T3742R — Fact-check nội dung mới của T3742

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3742 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-031 | Không có lỗi kiến thức trong phần mới của T3742 (câu thêm về giới hạn exactly-once end-to-end ở mục "Trả lời mẫu khi phỏng vấn"): Kafka transactions + `read_committed` chỉ bảo đảm exactly-once trong phạm vi Kafka→Kafka khi dùng đúng cơ chế đi kèm, không tự bao trùm DB/API bên ngoài; hướng DB/API ngoài cần at-least-once + inbox/outbox + đối soát — đúng như đã viết. Đã kiểm: phần nói dài 163 từ (đúng khai báo của T3742), không backtick, không `${`, không ký tự Trung/Nhật/Hàn, `node --check` OK. | Không sửa `js/data/q-microservices.js` |

Kiểm chứng: `node scripts/check-owned.js tasks/T3742R-review.md` → `check-owned: OK`. `node scripts/validate.js` toàn cục hiện đỏ do file ngoài quyền sở hữu (`q-devops.js` hỏng cú pháp/ký tự lạ, `lessons-devops.js`/`path.js` tham chiếu `devops-*` không tồn tại, `index-light.js` cũ) — đã đối chiếu `bash scripts/verify-staged.sh HEAD` → `verify: OK`, tức các lỗi này có sẵn ở worktree của agent khác, không phải do T3742R; không sửa file ngoài Owns theo AGENTS.md mục 2.3.
