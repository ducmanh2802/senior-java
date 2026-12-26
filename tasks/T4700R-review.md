# T4700R — Fact-check nội dung mới của T4700

Status: CANCELLED
Agent: opencode
Owns: `js/data/q-aws.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4700 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- aws-051: sửa "vượt quota tài khoản (mặc định 40.000 RRU/WRU/giây cho một table on-demand)" → quota là mỗi tài khoản mỗi vùng (Service Quotas), không phải mỗi table. Xóa mạo hợp "Mỗi exception kèm ThrottlingReason[] ... và resource ARN; ARN cho biết table hay index; ARN index là back-pressure GSI" (AWS SDK ThrottlingReason chỉ có reason + thời điểm, không có ARN); thay bằng lý do dạng IndexWrite... là dấu hiệu GSI gây back-pressure. Sửa trả lời mẫu ("đọc lý do trong ThrottlingReason" thay vì "throttlingReasons/ARN").
- aws-064: xóa mạo hợp tương tự về ThrottlingReason/resource ARN trong tổng tắt, bảng ba ngoại lệ và trả lời mẫu; sửa ví dụ đời thực ("theo dõi lý do trong ThrottlingReason") và Senior tip ("đọc lý do trong ThrottlingReason").
- aws-091: xóa mạo hợp "Ngoại lệ kèm resource ARN trỏ tới GSI" và "ngoại lệ reason/ARN / ARN index" trong phần back-pressure, nhận biết/cách sửa và ví dụ đời thực, thay bằng lý do IndexWrite... (choke từ GSI).
- validate.js → OK; check-owned: OK (js/data/q-aws.js).
Status: DONE
- 2026-12-26T15:32 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
