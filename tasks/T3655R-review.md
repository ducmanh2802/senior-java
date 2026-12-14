# T3655R — Fact-check nội dung mới của T3655

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3655 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

scenario-206 (js/data/q-scenario.js, nội dung mới của T3655): đã review kỹ thuật — không có lỗi kiến thức, không sửa nội dung.
- Đúng Kafka 3.x: max.poll.interval.ms mặc định 300000ms (5 phút); session.timeout.ms mặc định 45s từ Kafka 3.0 (KIP-735); mất mạng ngắn không gây rebalance, việc xử lý batch quá lâu mới gây.
- Đúng phạm vi EOS: atomic ghi topic Kafka + commit offset (isolation.level=read_committed, transactional.id, sendOffsetsToTransaction), KHÔNG bao phủ ghi DB → vẫn cần idempotent consumer + bảng dedup business key trong cùng transaction DB.
- Đúng Spring Kafka: Acknowledgment.acknowledge() + AckMode.RECORD commit offset từng record.
- Markup OK: không backtick, không ${, có Tóm tắt / Ví dụ đời thực / Trả lời mẫu / Senior tip, độ dài > 1500 ký tự.
node scripts/validate.js → OK. node scripts/check-owned.js → OK.
