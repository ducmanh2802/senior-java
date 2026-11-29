# T2965R — Fact-check nội dung mới của T2965

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2965 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Sửa typo markup ở lesson-jvm-034: `{{Map<K, V>>}}` → `{{Map<K, V>}}` (dòng 9512)
- Kiểm tra validation: không có lỗi cho lesson-jvm-033 và lesson-jvm-034
- Kiểm tra test-lessons.js: cả hai bài học pass (không xuất hiện trong danh sách fail)
- Các related IDs (jvm-001, jvm-004, jvm-013, jvm-014, jvm-021, jvm-028) đều tồn tại trong q-concurrency-jvm.js
- Các lỗi validation còn lại là pre-existing ở file khác (q-java.js, bugs.js, lessons-collections.js, lessons-modern.js, v.v.) không thuộc phạm vi task này
