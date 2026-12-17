# T3920R — Fact-check nội dung mới của T3920

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3920 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi. Hai hunk mới trong `js/data/q-java.js` đã fact-check xong: (1) HashSet lấy phần tử đầu không xác định — đúng; Jackson `ORDER_MAP_ENTRIES_BY_KEYS` sắp xếp key khi serialize JSON — đúng; Java 21 `SequencedMap`/`SequencedSet` có `getFirst()`/`getLast()` — đúng. (2) Chỉ sửa lỗi tiếng Việt ("nthrows"→"ném", "im silence"→"im lặng", "remember"→"nhớ"), nội dung kỹ thuật về fail-fast iterator giữ nguyên và đúng.
