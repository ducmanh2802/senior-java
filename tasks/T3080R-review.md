# T3080R — Fact-check nội dung mới của T3080

Status: DONE
Agent: opencode
Owns: `js/data/q-ai.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3080 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa trong js/data/q-ai.js:
- ai-126: Sửa câu SQL trong phần Retrieval có ACL — `AND acl IN (...)` bị đặt sau `LIMIT k` (cú pháp SQL sai). Đã đưa điều kiện lọc tenant vào WHERE trước ORDER BY/LIMIT.
- ai-148: Sửa phạm vi điểm cosine similarity — viết "0..1" sai, đúng là "-1 đến 1".
- ai-099: Sửa sai chính tả "Mọi khi" → "Mỗi khi" và xóa từ lẻ "nào" ở cuối câu.

Không có lỗi kiến thức khác (validate.js OK cho q-ai.js).
