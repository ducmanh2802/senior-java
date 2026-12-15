# T3814R — Fact-check nội dung mới của T3814

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3814 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Sửa claim sai trong câu cũ: "get() là structural modification ⇒ duyệt và get cùng lúc gây CME ngay cả single-thread"
Các hunk còn lại của T3814 (ConcurrentHashMap casTabAt/volatile/CounterCell, ArrayList vs LinkedList locality, modCount best-effort/CME, tokenizer parser core-133) đã kiểm tra: đúng kỹ thuật Java 17, không sửa.
validate.js toàn repo: 0 lỗi do q-java.js. Lỗi còn lại (labs-thread.js cú pháp, index-light/related/search-index cũ) do file khác của agent khác trong worktree (labs-thread.js tại HEAD vẫn hợp lệ), không thuộc quyền sở hữu task này, không sửa (AGENTS.md mục 3). check-owned: OK.