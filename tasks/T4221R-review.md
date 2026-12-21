# T4221R — Fact-check nội dung mới của T4221

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4221 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T4221 = `git diff HEAD -- js/data/q-system-design.js` (1 dòng, câu architecture-110 phần "Trả lời mẫu khi phỏng vấn").

| id | lỗi tìm thấy | đã sửa |
|---|---|---|
| architecture-110 | Không có lỗi kỹ thuật: mô tả API Gateway/BFF, over/under-fetching, pitfall BFF thành monolith, thư viện chung, gọi song song/cache — đúng với Spring Boot 3.x và kiến trúc microservices hiện hành. Không backtick, không `${`, không markup lỗi, không lẫn chữ nước ngoài ngoài thuật ngữ English giữ nguyên. | không (không có lỗi) |
| architecture-109, architecture-111 | Không thuộc diff mới của T4221 (nội dung đã có ở HEAD), không review lại theo nhiệm vụ T4221R. | không |

`node --check js/data/q-system-design.js`: OK. `node scripts/validate.js`: OK — không có lỗi. `node scripts/check-owned.js`: OK.
