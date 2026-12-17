# T3997R — Fact-check nội dung mới của T3997

Status: DONE
Agent: opencode
Owns: `js/data/q-kotlin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3997 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa số liệu vô căn cứ (fabricated numbers) trong các "Trả lời mẫu khi phỏng vấn":
- kotlin-001: Xoá "Trong thực tế, chuyển warn sang strict sau hai tuần làm NPE nullability giảm từ 23 xuống 2 mỗi tuần, và debug mỗi incident còn dưới 15 phút"
- kotlin-004: Sửa "thời gian debug incident ngắn hơn một nửa" (xoá số liệu cụ thể "giảm từ 25 xuống 8 phút")
- kotlin-053 (trước kotlin-005): Xoá "Kết quả: 0 lỗi khởi tạo embeddable trong 30 ngày", "giảm khoảng 120 dòng" trong cả Ví dụ đời thực và Trả lời mẫu
- kotlin-055 (trước kotlin-006): Xoá "Sau khi tăng HikariCP lên 50 và thêm bulkhead Semaphore, p99 về 240ms, throughput tăng 2,3 lần" trong Trả lời mẫu (giữ nguyên Ví dụ đời thực vì là case study giả định)
- kotlin-057 (trước kotlin-007): Xoá "1.2% request" trong cả Ví dụ đời thực và Trả lời mẫu

Validation: node scripts/validate.js → OK. check-owned: OK.
