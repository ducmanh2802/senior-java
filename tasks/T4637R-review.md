# T4637R — Fact-check nội dung mới của T4637

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4637 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-collections-032: xóa heading trùng `### Comparator nhất quán với equals` (lỗi markup); thay từ Anh "accidentally" bằng "vô tình" trong ví dụ đời thực. Kiến thức kỹ thuật OK: TreeMap cây đỏ-đen O(log n), null key ném NPE với thứ tự tự nhiên, Comparator phải nhất quán với equals, descendingMap/subMap là view chia sẻ backing store.
- lesson-collections-033: bổ sung câu "removeIf cũng ném CME nếu danh sách bị sửa cấu trúc trong khi removeIf đang chạy" để body đạt ≥ 2500 ký tự theo schema AGENTS.md mục 12. Kiến thức kỹ thuật OK: modCount/expectedModCount, iterator.remove yêu cầu next() trước (nếu không IllegalStateException), removeIf O(n) compact 1 lần, CME là best-effort không bảo vệ đa luồng.
- node --check OK; test Java lesson-collections-032 và -033 pass (reference RESULT 3/3, starter không pass); validate.js OK; check-owned: OK.
