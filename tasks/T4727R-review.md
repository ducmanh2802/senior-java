# T4727R — Fact-check nội dung mới của T4727

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4727 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- 2026-12-31 review: đã review 10 câu mới của T4727 (qz-python-029..033, qz-dataeng-016..020) trong `js/data/quiz-gaps.js`.
- qz-python-029: option 1 là "[1, 1]" chỉ nêu dòng print thứ hai; sửa thành "[1] rồi [1, 1]" để khớp output của hai lần `print(f())` (đáp án index 1 giữ nguyên).
- qz-python-033: bỏ sai "Python < 3.10" — annotation mặc định vẫn được đánh giá lúc định nghĩa; 3.14+ mới lazy theo mặc định (PEP 649). Đổi option 0 "Lỗi runtime..." thành "Lỗi cú pháp..." (tránh trùng option 1 và đúng loại lỗi NameError, không phải SyntaxError); sửa built-in generics 3.10+ → 3.9+ (PEP 585); sửa senior tip FastAPI/Pydantic: cần resolve annotation/forward reference khi build schema, chứ không phải "không được hoãn đánh giá".
- qz-dataeng-017: làm rõ bullet "Thêm enum value" — thêm symbol thường tương thích backward nhưng không forward; chỉ không breaking khi consumer/schema phía sau xử lý giá trị lạ hoặc đã cập nhật, để không suy rộng sai.
- qz-dataeng-019: sửa triệu chứng "query scan toàn bộ partition" (không khớp đáp án compaction/expire snapshots) thành "mỗi lần query tốn rất lâu và đọc rất nhiều file dù chỉ cần một ngày dữ liệu" để nguyên nhân/đáp án khớp nhau.
- qz-python-030, qz-python-031, qz-python-032, qz-dataeng-016, qz-dataeng-018, qz-dataeng-020: không có lỗi kiến thức; giữ nguyên nội dung.
- Kết quả: `node --check` OK; `node scripts/build-light-index.js` chạy; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4727R-review.md` → `check-owned: OK`.
