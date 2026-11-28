# T2933R — Fact-check nội dung mới của T2933

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2933 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ nội dung mới của T2933, file js/data/q-concurrency-jvm.js):
- jvm-092: chữ "Pausa" → "Pause" trong bảng chọn GC (2 chỗ); "pausa" → "pause" trong trả lời mẫu.
- jvm-094: "đọc vàoRAM" → "đọc vào RAM"; G1 region mặc định cho heap 8 GB là 4 MB (≈ heap/2048), không phải 2 MB → "mỗi file 20 MB là 5 vùng humongous" (không phải 10 vùng).
- Các flag/JFR/jstat/jcmd trong 3 câu đã kiểm tra: hợp lệ. Không có backtick/${, không có field thêm, ID tăng dần (jvm-092..094).
validate.js: file của task sạch (0 lỗi). Lỗi còn lại là q-frontend.js:frontend-042 (inline code chứa { } lồng nhau) — tệp không sở hữu, không sửa theo quy tắc 3 AGENTS.md.
