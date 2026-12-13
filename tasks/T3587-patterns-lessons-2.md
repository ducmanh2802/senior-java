# T3587 — 5 bài học Design Pattern tiếp theo (lesson-patterns-006..010)

Status: DONE

Added 5 lessons lesson-patterns-006..010 (Factory Method, Adapter, Proxy, Chain of Responsibility, State) to js/data/lessons-patterns.js, each with ~~~flow + ~~~seq, a self-checking Java exercise, 3 check questions, and refs with a verified YouTube video. All exercise references pass (6/6, 6/6, 4/4, 5/5, 9/9). check-links: 10 links, 0 broken, video titles matched to oEmbed exactly. build-light-index + validate → OK; check-owned → OK.
Agent: (free)
After: T3582
Owns: `js/data/lessons-patterns.js`

## Việc cần làm
Đọc file task T3582 (cùng định dạng, cùng yêu cầu chất lượng và cách kiểm tra) và phần đã thêm ở task đó để **không trùng ý**, id nối tiếp.
Tiêu đề bắt đầu bằng tên pattern: Factory Method, Adapter (bọc API bên thứ ba/legacy), Proxy (Spring AOP, @Transactional, self-invocation), Chain of Responsibility (filter chain, validator), State (vòng đời đơn hàng/giao dịch). Mỗi bài có ~~~flow cấu trúc + ~~~seq luồng gọi, bài tập Java tự chấm, refs có ≥ 1 video đã kiểm bằng check-links.

## Kiểm tra
Như task T3582; cuối cùng `node scripts/build-light-index.js` (nếu đổi dữ liệu câu hỏi/bài học/quiz) và `node scripts/validate.js` → OK.

## Notes
- Lưu ý cho integrator: khi chạy T3587, `js/data/lessons-patterns.js` trong worktree/HEAD chỉ có khung rỗng (không thấy lesson-patterns-001..005 của T3582 dù task đó ghi DONE). Đã thêm 006..010 với `order` 6..10, tiêu đề không trùng T3582; cần merge phần 001..005 của T3582 vào cùng file khi tích hợp nếu phần đó nằm ở worktree khác.
- Validate còn cảnh báo (không phải lỗi): 5 bài mới chưa nằm trong PATH (`path.js` do integrator sở hữu) và `related-index.js`/`search-index.js` cũ theo dữ liệu toàn repo — integrator rebuild lúc tích hợp. Đã chạy `build-light-index.js` theo yêu cầu task.
- Nội dung viết cho người đọc chưa quen công nghệ: giải thích thuật ngữ ngay lần đầu xuất hiện (legacy, transaction/rollback, AOP, filter, optimistic locking…), có bảng trade-off, bẫy production và mẫu trả lời phỏng vấn ở mỗi bài.
Reviewed-by: kilo (T3587R)
