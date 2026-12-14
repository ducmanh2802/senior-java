# T3735R — Fact-check nội dung mới của T3735

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3735 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- aws-133: Sửa chi phí Shield Advanced từ "3.000 USD/tháng/resource" thành "3.000 USD/tháng/tổ chức + phí data transfer"; sửa WAF pricing từ "1 USD/triệu rule evaluation" thành "~1 USD/triệu request (web ACL + rule)"; sửa AWS Managed Rules pricing ghi rõ Core Rule Set miễn phí; sửa "tầm chỉ đầu tiên" thành "lớp bảo vệ đầu tiên"; cập nhật ví dụ đời thực cho đúng pricing.
- aws-134: Sửa lỗi bảo mật nghiêm trọng: IV tĩnh (all-zero) trong AES-GCM → sinh IV ngẫu nhiên 12 byte bằng SecureRandom, lưu IV kèm ciphertext; thêm region vào KmsClient builder; cập nhật code Java và giải thích.
- aws-135: Sửa TransactWriteItems limitation: "chỉ một bảng/region" → "cùng region/account (có thể cross nhiều bảng)"; sửa ví dụ đời thực cho đúng (service tách biệt, không phải shard bảng); thêm compensation cho bước 4 thất bại; thêm region vào SfnClient builder; dùng environment variable cho state machine ARN; sửa ký tự "跨" thành "cross".
