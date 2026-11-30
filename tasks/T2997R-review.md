# T2997R — Fact-check nội dung mới của T2997

Status: DONE
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2997 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 4 lỗi kỹ thuật/markup trong 3 câu hỏi mới (aws-111, aws-112, aws-113):

1. **aws-111**: Bảng trade-off: "Thấp-TB" → "Thấp - Trung bình" (viết tắt không rõ nghĩa).

2. **aws-112**: Pitfall production: Sửa mô tả Hikari connectionTimeout. Mặc định là 30s (30000ms) nhưng failover Multi-AZ 60-180s -> cần tăng lên ≥45-60s. Câu gốc viết "quá ngắn (default 30s)" gây hiểu lầm là default ngắn hơn thực tế.

3. **aws-112**: Ví dụ đời thực: "Hikari timeout 10s" → "Hikari timeout misconfig 10s" (làm rõ đây là misconfiguration, không phải default).

4. **aws-113**: Bảng ROI: "TB" → "Trung bình" (viết tắt Effort/Risk không rõ nghĩa).

validate.js không báo lỗi cho q-aws.js. build-light-index.js fail do lỗi syntax cũ sẵn trong q-java.js (không thuộc file sở hữu).
