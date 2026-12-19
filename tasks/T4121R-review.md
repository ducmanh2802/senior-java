# T4121R — Fact-check nội dung mới của T4121

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4121 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 14 câu trắc nghiệm mới (qz-collections-007 → 020) trong js/data/quiz-java.js (nội dung mới của T4121, chưa có tại HEAD).
Không có lỗi kỹ thuật cần sửa:
- List.of immutable → set ném UnsupportedOperationException (007) ✓
- ArrayList fail-fast ConcurrentModificationException khi add trong for-each (008) ✓
- PriorityQueue min-heap poll hai lần → 1, 3 (009) ✓
- HashMap key mutable đổi sau put → get trả null, lạc bucket (010) ✓
- HashMap(7): tableSizeFor=8, ngưỡng 6, phần tử thứ 7 co 8→16, sau 11 phần tử capacity 16 (011) ✓
- LinkedHashMap accessOrder LRU, removeEldestEntry xoá "b" (012) ✓
- ConcurrentHashMap iterator weakly consistent + size() ước lượng (multi, 013) ✓
- computeIfAbsent khoá bin, hàm mapping có thể chạy 2 lần (014) ✓
- Set.of phần tử trùng ném IllegalArgumentException (015) ✓
- PriorityQueue constructor heapify O(n) vs offer O(n log n) (016) ✓
- TreeMap subMap view put key ngoài phạm vi ném IllegalArgumentException (017) ✓
- List<Integer>.remove(20) hiểu là chỉ số → IndexOutOfBoundsException (018) ✓
- Iterator.remove + removeIf an toàn khi xoá trong khi duyệt (multi, 019) ✓
- ArrayList add 11 phần tử: capacity 10 → grow 15 (020) ✓
Markup: không có backtick, không có ${, dùng ~~~java + {{code}} đúng chuẩn. Không có chữ nước ngoài lẫn ngoài thuật ngữ kỹ thuật. multi: true có "(Chọn 2)" và answer tăng dần, trong phạm vi options.
validate.js → OK. build-light-index.js đã chạy. check-owned: OK.
