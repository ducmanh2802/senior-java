# T3213R — Fact-check nội dung mới của T3213

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3213 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong lesson-collections-016 (nội dung T3213 đã áp dụng): cơ chế modCount/CME, iterator.remove(), removeIf(), chỉ số lui, ListIterator.set(), bản sao, CopyOnWriteArrayList đều chính xác. Không markup lỗi, không chữ nước ngoài lẫn vào. validate.js không báo lỗi cho file này; `node scripts/test-lessons.js lesson-collections-016` → 2/2 bài tập pass. Không sửa gì (không có lỗi để sửa).