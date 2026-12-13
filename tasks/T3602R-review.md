# T3602R — Fact-check nội dung mới của T3602

Status: DONE
Agent: opencode
Owns: `js/data/q-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3602 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

osnet-041 (mới): sửa số liệu vô căn cứ trong "Ví dụ Đo":
- BDP = 1 Gbps × 150 ms = 150 Mbit ≈ 18.75 MB (file viết sai 187.5 MB, sai lệch 10×).
- Throughput với window 128 KB tại RTT 150 ms ≈ 7 Mbps (file viết sai 0.85 Mbps, nhầm bit/byte).
- `seen` (Axon 2025, viblo.asia) đã kiểm chứng link thật → giữ nguyên.
Không có lỗi kỹ thuật khác (API/flag, cơ chế, markup) trong osnet-041. validate.js OK, check-owned OK.
