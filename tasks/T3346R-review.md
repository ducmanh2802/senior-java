# T3346R — Fact-check nội dung mới của T3346

Status: DONE
Agent: opencode
Owns: `js/data/lessons-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3346 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 3 bài học mới của T3346 (lesson-osnet-001/002/003). Sửa các lỗi kỹ thuật:

- **lesson-osnet-001**: Nhầm lẫn ý nghĩa cột của `ss -lnt` cho socket LISTEN. Đúng ra **Recv-Q = số kết nối đã handshake xong đang chờ trong accept queue**, **Send-Q = trần backlog (max)**. Bản gốc nói ngược ("Send-Q = queue hiện tại + backlog", "Send-Q chạm backlog"). Đã sửa ở: mục "Dấu hiệu quá tải", "Ví dụ đời thực", "Lỗi thường gặp", "Kiểm tra nhanh" câu 4, "Liên hệ phỏng vấn", và đáp án câu trắc nghiệm #4.
- **lesson-osnet-002**: (1) Sơ đồ seq dùng cú pháp mermaid `note right of Pool/LB` mà parser không hỗ trợ (sinh actor lạ "right of Pool/LB") → đổi thành `note Pool:` / `note LB:`. (2) Lẫn 1 từ tiếng Tây Ban Nha "siquiera" trong đáp án câu #4 → sửa thành "kịp".
- **lesson-osnet-003**: (1) Số liệu ví dụ đời thực mâu thuẫn: 900×30s=27.000 < 28.232 nhưng lại báo cạn port → sửa thành 900×60s=54.000 (vượt 28.232). (2) Bảng giải pháp ghi "tcp_fin_timeout giảm TIME_WAIT" là sai cơ chế: `tcp_fin_timeout` chỉ điều chỉnh FIN_WAIT_2, TIME_WAIT cố định 60s (2×MSL) → sửa lại.

Không có lỗi markup/backtick/`${`. `node --check` OK; `node scripts/test-lessons.js lesson-osnet-00{1,2,3}` đều pass (4/4, 6/6, 7/7).

Lỗi validate còn lại của `lessons-osnet.js` (related "osnet-001/002/003/004") KHÔNG phải lỗi nội dung: do `q-osnet.js` (task khác sở hữu) đang lỗi cú pháp tạm thời nên chưa nạp câu hỏi, khiến mọi id osnet bị coi là không tồn tại. Các id related đều có thật trong `q-osnet.js`; sẽ hết khi `q-osnet.js` được sửa. Không sửa file ngoài phạm vi (Owns: lessons-osnet.js).
