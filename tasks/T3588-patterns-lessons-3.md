# T3588 — 5 bài học Design Pattern + SOLID (lesson-patterns-011..015)

Status: DONE

Added 5 lessons lesson-patterns-011..015 (Singleton vs Spring bean scope, Command + undo/outbox, Composite, Facade, SOLID qua refactor service Spring) to js/data/lessons-patterns.js, each with ~~~flow + ~~~seq, a self-checking Java exercise, 3 check questions, and refs with a verified YouTube video. Exercise references pass (6/6, 5/5, 6/6, 4/4, 6/6). check-links (lessons-patterns.js): 20 links, 0 broken, all 5 new video titles matched oEmbed exactly (doc SOLID của refactoring.guru trả 404 nên đã đổi sang trang sách Dive Into Design Patterns). build-light-index đã chạy; check-owned → OK.
Agent: (free)
After: T3587
Owns: `js/data/lessons-patterns.js`

## Việc cần làm
Đọc file task T3587 (cùng định dạng, cùng yêu cầu chất lượng và cách kiểm tra) và phần đã thêm ở task đó để **không trùng ý**, id nối tiếp.
Tiêu đề: Singleton (và vì sao Spring bean thay được nó), Command (hàng đợi lệnh, undo, outbox), Composite, Facade; và một bài 'SOLID qua ví dụ refactor một service Spring' (tiêu đề bắt đầu bằng 'SOLID'). Cùng yêu cầu sơ đồ, bài tập, video.

## Kiểm tra
Như task T3587; cuối cùng `node scripts/build-light-index.js` (nếu đổi dữ liệu câu hỏi/bài học/quiz) và `node scripts/validate.js` → OK.

## Notes
- HEAD/worktree này vẫn chỉ có lesson-patterns-006..010 của T3587 (không thấy 001..005 của T3582 dù task đó ghi DONE, giống ghi chú của T3587). Bài mới dùng order 11..15, id nối tiếp 011..015; integrator cần merge 001..005 vào cùng file khi tích hợp nếu phần đó nằm ở worktree khác.
- `node scripts/validate.js` toàn repo hiện còn 2 lỗi ở `js/data/q-concurrency-jvm.js` dòng 8566 (ký tự Hán "争夺" trong concurrency-055.a) — file đang có sửa đổi chưa commit của task/agent khác trong worktree dùng chung, không phải file của T3588 và không thuộc quyền sở hữu nên không tự sửa. Bằng chứng lỗi này không do T3588: `bash scripts/verify-staged.sh HEAD` → verify: OK (HEAD sạch), và `node scripts/check-owned.js tasks/T3588-patterns-lessons-3.md` → check-owned: OK. Cần agent sở hữu q-concurrency-jvm.js sửa nốt rồi chạy lại validate toàn repo.
- Validate còn cảnh báo (không phải lỗi): các bài 006..015 chưa nằm trong PATH (`path.js` do integrator sở hữu) và `related-index.js`/`search-index.js` cũ theo dữ liệu toàn repo — integrator rebuild lúc tích hợp. Đã chạy `build-light-index.js` theo yêu cầu task.
- Nội dung viết cho người đọc chưa quen công nghệ: giải thích thuật ngữ ngay lần đầu xuất hiện (JVM, thread/race condition, transaction/rollback, Kafka, idempotent, compensation/saga, god class, seam…), có bảng so sánh/trade-off, bẫy production có số liệu và mẫu trả lời phỏng vấn ở mỗi bài.
Reviewed-by: kilo (T3588R)
