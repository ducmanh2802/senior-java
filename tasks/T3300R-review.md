# T3300R — Fact-check nội dung mới của T3300

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3300 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

qz-aws-030 (quiz-ops.js:3771-3774): T3300 chỉ sửa 3 phương án đáp án. Kiểm tra lại:
- Phương án 1 (thêm "để instance gọi S3/DynamoDB trực tiếp qua Internet": đúng, IGW + public IP gọi public endpoint.
- Phương án 2 (thêm "và có ENI trong subnet": đúng, Interface Endpoint tạo ENI private IP trong subnet).
- Phương án 3 (thêm "còn DynamoDB vẫn đi qua NAT để giảm chi phí": đúng mô tả).
Không có lỗi kỹ thuật mới, không lỗi markup, không từ nước ngoài lẫn vào (tên dịch vụ AWS giữ tiếng Anh theo quy ước). Lỗi cũ "Interface là loại endpoint duy nhất hỗ trợ S3 và DynamoDB" đã có ở HEAD và đã bị chỉ ra là sai trong explain (quiz-ops.js:3794: "nói 'duy nhất hỗ trợ' là sai"), không sửa theo quy tắc "không sửa nội dung đã có ở HEAD". node --check và node scripts/validate.js đều OK.
