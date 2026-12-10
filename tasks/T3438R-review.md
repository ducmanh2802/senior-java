# T3438R — Fact-check nội dung mới của T3438

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3438 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ nội dung mới của T3438 trong `js/data/quiz-java.js` (qz-concurrency-106..115). Đã kiểm chứng thực tế trên JDK 17 bằng chương trình Java tạm (ngoài repo): hành vi thread của `thenApply` trên future đã hoàn thành, kiểu/bọc exception truyền vào `exceptionallyCompose`, ngữ nghĩa ném exception/trả null/đệ quy của `ConcurrentHashMap.compute`, và việc `AtomicStampedReference` không tự tăng stamp — tất cả khớp với các sửa đổi dưới đây. `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại thuộc file của task khác, có từ trước).

Các lỗi kỹ thuật đã sửa trực tiếp:

- `qz-concurrency-107`: diễn giải cũ nói stamp "được tăng lên" mỗi lần cập nhật như thể lớp tự tăng. Sửa rõ: `AtomicStampedReference` **không tự tăng stamp**; code gọi phải tự truyền stamp tăng dần ở mỗi lần CAS (đã kiểm chứng: CAS với stamp cũ giữ nguyên vẫn thành công nếu không đổi stamp kỳ vọng).
- `qz-concurrency-111`: diễn giải cũ khẳng định `ex` thường là `CompletionException` và luôn lấy lỗi gốc bằng `ex.getCause()`. Kiểm chứng JDK 17 cho thấy: khi bước trước ném trong thân hàm thì `ex` là `CompletionException` bọc lỗi gốc, nhưng khi future hoàn thành lỗi trực tiếp (`failedFuture`/`completeExceptionally`) thì `ex` chính là exception gốc và `getCause()` là `null`. Đã sửa câu lưu ý cho đúng cả hai trường hợp và hướng dẫn bóc lớp `CompletionException` nếu có.
- `qz-concurrency-115`: timeline minh hoạ trong explain tự mâu thuẫn — request đọc timeout "đã là giá trị mới" rồi reload gán xong cả hai trường, đọc retry mới thì được cặp nhất quán (mới/mới), không phải cặp lẫn. Đã thay bằng hai timeline đúng: (timeout cũ → reload → retry mới) và chiều ngược (reload mới ghi timeout chưa ghi retry → timeout mới đi cùng retry cũ, đúng triệu chứng ở đề).

Các câu còn lại (106, 108, 109, 110, 112, 113, 114) không phát hiện lỗi kỹ thuật: đáp án đúng, cơ chế CAS/happens-before qua `submit`/`Future.get()`, trần throughput theo Little (pool 10 × 50 ms = 200 query/giây, mặc định chờ kết nối HikariCP 30 giây), chạy đồng bộ của `thenApply` trên future đã hoàn thành, giữ nguyên mapping khi remapping ném exception, deadlock do gọi callback trong khóa ("open call"), và phạm vi JEP 491 (chỉ gỡ pinning của `synchronized`, native frame vẫn pin trên Java 24) đều đúng chuẩn. Không sửa văn phong, không thêm/xoá mục, không đụng nội dung đã có ở HEAD.
