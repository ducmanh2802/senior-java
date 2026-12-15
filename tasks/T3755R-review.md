# T3755R — Fact-check nội dung mới của T3755

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3755 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- concurrency-099: xoá 2 dòng rác (`EOF` và `node scripts/qtool.js apply t3764_fix.qt`) bị chèn vào giữa nội dung đáp án (trong template literal), làm hỏng nội dung đáp án. Không có lỗi kiến thức: claim "JDK 24 (JEP 491) bỏ pinning synchronized cho hầu hết trường hợp" và ref https://openjdk.org/jeps/491 đã xác nhận đúng theo openjdk.org.
- validate.js → OK. check-owned: OK (js/data/q-concurrency-jvm.js). Không thêm/sửa câu hỏi nên không chạy build-light-index.
