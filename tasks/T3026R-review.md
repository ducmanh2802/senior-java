# T3026R — Fact-check nội dung mới của T3026

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3026 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Reviewed 10 new quiz questions (qz-core-085 through qz-core-094). All technically correct:
- qz-core-085: String pool intern behavior ✓
- qz-core-086: Integer cache -128..127 ✓
- qz-core-087: equals/hashCode contract violations (multi-select) ✓
- qz-core-088: Checked exception definition ✓
- qz-core-089: try-with-resources LIFO close order ✓
- qz-core-090: Type erasure consequences (both correct) ✓
- qz-core-091: PECS - producer extends ✓
- qz-core-092: final method prevents override ✓
- qz-core-093: static field belongs to class ✓
- qz-core-094: Java pass-by-value ✓

No markup errors (no backticks, no ${ issues). node scripts/validate.js shows no errors for new questions. Existing validation errors are in unrelated files not owned by this task.
