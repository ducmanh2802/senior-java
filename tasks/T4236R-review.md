# T4236R — Fact-check nội dung mới của T4236

Status: DONE
Agent: opencode
Owns: `js/data/q-microservices.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4236 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review T4236 (6 câu đã rà soát: microservices-185..190). Nội dung mới = `git diff HEAD -- js/data/q-microservices.js` gồm 2 dòng sửa từ nước ngoài, đã có trong working tree và review xác nhận đúng:

| id | lỗi | đã sửa |
|---|---|---|
| microservices-185 | không lỗi | — |
| microservices-186 | "Équipe SRE/platform" là từ Pháp | Đã đổi thành "Đội SRE/platform" (có trong working tree), review xác nhận, không lỗi khác |
| microservices-187 | không lỗi | — |
| microservices-188 | "Lần đầu trialling" là từ Anh | Đã đổi thành "Lần đầu thử nghiệm" (có trong working tree), review xác nhận, không lỗi khác |
| microservices-189 | không lỗi | — |
| microservices-190 | không lỗi | — |

Kết quả: không còn lỗi kỹ thuật/markup/từ nước ngoài trong nội dung mới. `node --check js/data/q-microservices.js` OK; `node scripts/check-owned.js tasks/T4236R-review.md` → OK; `node scripts/validate.js` không báo lỗi thuộc `js/data/q-microservices.js`. Các lỗi còn lại của validate.js (lessons-api.js, index-light.js, related-index.js, search-index.js) nằm ngoài quyền sở hữu task này, không sửa theo AGENTS.md mục 3.
