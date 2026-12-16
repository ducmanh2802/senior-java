# T3841R — Fact-check nội dung mới của T3841

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3841 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Không tìm thấy lỗi kiến thức trong nội dung mới của T3841 (js/data/q-spring-data.js). Tất cả 7 đoạn bổ sung vào phần "Trả lời mẫu khi phỏng vấn" (câu N+1, persistence context, OSIV, optimistic locking, IDENTITY batching, cascade/orphanRemoval, cache L2) được kiểm tra lại về mặt kỹ thuật (Java 17/21, Spring Boot 3.x, Hibernate 6) và đều đúng; không có API/flag bịa, mặc định sai, cơ chế nói ngược hay số liệu vô căn cứ. Các thay đổi `+- **X**` → `- **X**` trong mục "Thuật ngữ cần nắm" là sửa markup lỗi đầu dòng (đã có trong working tree của T3841, không phải nội dung HEAD). Không có backtick, `${` hay chữ nước ngoài lẫn vào đoạn mới. `node --check js/data/q-spring-data.js`: OK. `node scripts/check-owned.js tasks/T3841R-review.md`: check-owned: OK.
Chặn validate.js đầy đủ: `js/data/labs-sql-2.js` có lỗi cú pháp `Unexpected token ']'` do thay đổi của agent khác trong working tree (file hợp lệ ở HEAD, không do tác vụ này sở hữu, không được sửa theo quy tắc #3 AGENTS.md). Lỗi này cũng chặn `node scripts/build-light-index.js`, nên `index-light.js` vẫn cũ. Các lỗi này không liên quan đến js/data/q-spring-data.js (validate không báo lỗi file này).
