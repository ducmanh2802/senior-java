# T3748R — Fact-check nội dung mới của T3748

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3748 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- sd-113: Sửa sơ đồ ~~~seq — loại bỏ cú pháp `alt`/`else`/`end` (không được hỗ trợ bởi js/core/diagram.js) và giảm số actors từ 8 xuống 6 (gộp API gateway + Upload svc thành "API Gateway", gộp OCR + FaceMatch thành "AI Services"), thay bằng `note` để chỉ ra luồng điều kiện auto-approve vs manual review.
- Kiểm tra kỹ thuật: số liệu ước lượng (TPS, storage, latency) của cả sd-112 (BNPL) và sd-113 (eKYC) đều đúng toán học và phù hợp thực tế. Cơ chế atomic credit deduction, presigned URL upload, NFC chip verification, grace period, three-way settlement reconciliation đều chính xác.
- Không phát hiện lỗi markup (backtick, `${`, fence ~~~), không có ký tự lạ (Trung/Nhật/Hàn/Cyrillic/Ả Rập/Thái).
- node scripts/validate.js → OK. node scripts/check-owned.js → OK.
