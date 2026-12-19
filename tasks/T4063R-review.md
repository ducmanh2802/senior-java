# T4063R — Fact-check nội dung mới của T4063

Status: DONE
Agent: opencode
Owns: `js/data/quiz-osnet.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4063 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi kỹ thuật đã sửa (theo id):
- qz-osnet-076: Bỏ sai số "cookie TTL mặc định 24h" (TFO cookie gắn với secret key của server trong RAM, không có con số 24h cố định; liên quan tcp_fastopen_key_rotate). Bỏ sai số "tcp_fastopen bit 2" (param chỉ nhận 0–3; kernel tự fallback khi cookie bị từ chối, không phụ thuộc bit nào). Cập nhật phần giảm thiểu và lý do đáp án C theo đó.
- qz-osnet-080: Sửa default socket buffer (tcp_wmem max thường 4MB, tcp_rmem max thường 6MB, không phải cả hai 6MB); BDP 1Gbps x 80ms = 10MB giữ nguyên.
- qz-osnet-083: Sửa mâu thuẫn đáp án/giải thích (ioRatio chia thời gian I/O/task trong 1 event loop, KHÔNG chia connection giữa thread; giải thích trước đó bác chính đáp án A). Bỏ sai số "EpollEventLoopGroup() mặc định 1 thread trên Epoll" (mặc định availableProcessors x 2, như NIO). Sửa lý do D: childOption đặt trên channel đã accept, SO_REUSEPORT là bên boss và không cân bằng carga worker thread.
Câu 077, 078, 079, 081, 082, 084, 085: không có lỗi kiến thức, giữ nguyên.
Lỗi validate.js còn lại (labs-thread-test.js chưa khai báo manifest, path.js lessons) là của file khác/agent khác trong worktree chung, không phải file sở hữu của task này — không được sửa theo luật 3.
