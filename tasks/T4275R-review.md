# T4275R — Fact-check nội dung mới của T4275

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4275 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `customer_notified` SLA row (q-banking.js): cột Warning/Critical bị đảo (`> 99.5% | > 99.9%` → `> 99.9% | > 99.5%`). Quy ước bảng: cột 2 = ngưỡng sớm/chặt hơn (tương tự `< 8s | < 15s`, `< 0.5% | < 2%`), cột 3 = ngưỡng muộn/l Flexible hơn; thứ tự cũ gây critical bật trước warning.
- Race condition hạn mức ngày (q-banking.js): số liệu 60 triệu → 30 triệu để thực tế minh hoạ race (với 60 triệu cả hai yêu cầu đều từ chối đúng, không vượt được hạn mức).
- Không còn lỗi kỹ thuật/markup khác trong phần mới của T4275: không backtick, không `${`, thuật ngữ kỹ thuật đã định nghĩa (break-glass, ON CONFLICT DO NOTHING, REVERSED…), không dùng Kafka/K8s/AWS giả.
