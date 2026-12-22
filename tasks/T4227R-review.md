# T4227R — Fact-check nội dung mới của T4227

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4227 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed qz-concurrency-066..075 (volatile/ArrayList, happens-before start/join/Future.get, FixedThreadPool sizing, thenApply thread, Future.get/CompletionException, ConcurrentHashMap iterator+null, deadlock Coffman, virtual threads CPU-bound, AtomicInteger.updateAndGet side-effect, shutdown/shutdownNow). Tất cả đáp án và giải thích đúng kỹ thuật, multi-answer mảng tăng đúng范围, ID tăng dần 066→075, không backtick/`${` bên trong nội dung. Không có lỗi kiến thức → không sửa gì. `node scripts/validate.js` → OK, `check-owned: OK`.
