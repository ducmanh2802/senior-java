# T4044R — Fact-check nội dung mới của T4044

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4044 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js: quiz-java.js không có lỗi. Lỗi duy nhất của toàn repo là `labs-thread-test.js` chưa khai báo trong `js/core/data-manifest.js` — file không sở hữu, đã tồn tại trước (untracked), không sửa theo quy tắc 3 AGENTS.md.
node scripts/check-owned.js tasks/T4044R-review.md → OK.

## Notes
Review xong 10 câu trắc nghiệm mới của T4044 trong `js/data/quiz-java.js` (qz-concurrency-156 → qz-concurrency-165, topic concurrency, xem `git diff HEAD -- js/data/quiz-java.js`):

- Kỹ thuật: volatile chỉ biến tham chiếu mảng (không lan phần tử) + AtomicIntegerArray; happens-before unlock→lock và ghi-đọc volatile; Thread.sleep không tạo happens-before; FixedThreadPool hàng vô hạn: 4 chạy/196 chờ, maximumPoolSize vô hiệu; CompletableFuture thenApply/thenCompose/exceptionally và executor của supplyAsync; ConcurrentHashMap.compute trả null xóa mapping; deadlock chữa bằng sắp xếp khoá theo id; CallerRunsPolicy caller tự chạy (backpressure); AtomicInteger ABA (1→2→1) sửa bằng AtomicStampedReference/AtomicMarkableReference; long không volatile có thể đọc "nửa-nửa" trên JVM 32-bit (JLS 17.4.8), sửa bằng volatile long/AtomicLong. Tất cả 10 câu đúng chuẩn Java 17/JMM, không bịa API, mặc định chính xác.
- Markup: không backtick, không `${` trong template literal, các khối `~~~` đóng đúng; câu multi có "(Chọn 2)" khớp answer dài 2; đáp án đúng rải đều vị trí.
- Không có chữ nước ngoài lẫn vào. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.

Không có lỗi kiến thức hay markup trong phần sở hữu → Notes "không có lỗi".
