# T2945R — Fact-check nội dung mới của T2945

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2945 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 10 câu mới (qz-concurrency-076 … 085). Đã fact-check từng câu:
- 076 allOf trả `CompletableFuture<Void>`, phải join từng future — đúng.
- 077 LongAdder throughput cao hơn khi tranh chấp, sum() xấp xỉ; synchronized đúng nhưng chậm — đúng.
- 078 while thay if (spurious wakeup + nhiều consumer) — đúng.
- 079 cancel(true) gửi interrupt, socket read cổ điển không phản hồi interrupt — đúng.
- 080 volatile áp lên tham chiếu mảng, không lên từng phần tử — đúng.
- 081 LinkedBlockingQueue mặc định Integer.MAX_VALUE; ArrayBlockingQueue cố định; put chặn, offer trả false — đúng.
- 082 StampedLock optimisticRead + validate, lùi về readLock — đúng.
- 083 final field freeze + this-escape phá vỡ đảm bảo — đúng.
- 084 pool hóa virtual thread là anti-pattern (thread-per-task) — đúng.
- 085 thread starvation deadlock trên fixed pool — đúng.

Không sửa nội dung (không có lỗi). `node --check js/data/quiz-java.js` OK. `node scripts/validate.js` không báo lỗi nào thuộc quiz-java.js (các lỗi còn lại thuộc file khác: aws.js, lessons-*.js — không thuộc quyền sở hữu task này).
