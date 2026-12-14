# T3712R — Fact-check nội dung mới của T3712

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3712 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới của T3712 trong `js/data/lessons-collections.js` (chỉ `lesson-collections-023`), đã sửa các lỗi kỹ thuật sau (không chỉnh văn phong/bố cục, không đụng nội dung ở HEAD):

- `lesson-collections-023` (goals): câu "HashMap/TreeMap/LinkedHashMap khong cho phep khoa null hay gia tri null" sai và mâu thuẫn với chính body — sửa thành HashMap/LinkedHashMap cho phép 1 khóa null + giá trị null, TreeMap mặc định không cho khóa null nhưng cho giá trị null.
- `lesson-collections-023` (mục HashMap, hashCode kém): câu "HashMap tro thanh danh sach lien ket, tat ca thao tac O(n)" sai với Java 8+ (bin được treeify khi >8 phần tử, đã nêu ngay câu trước) — sửa thành nhiều khóa cùng bucket nên chậm hơn nhiều so với O(1), dù đã chuyển bin thành cây.
- `lesson-collections-023` (mục HashMap, thread-safe): bỏ khẳng định ghi đồng thời gây "vo han vong lap (resize)" — cơ chế resize vòng lặp vô hạn là lỗi thời Java 7, không đúng với Java 17/21; chỉ còn mất dữ liệu.
- `lesson-collections-023` (mục TreeMap): điều kiện comparator không nhất quán với equals bị nói ngược (text cũ: equals nhưng compare ≠ 0 → bị coi là một khóa). Thực tế equals nhưng compare ≠ 0 thì TreeMap coi là 2 khóa khác nhau; bị ghi đè xảy ra khi equals khác nhau nhưng compare = 0 — đã sửa thành trường hợp sau.
- `lesson-collections-023` (mục LinkedHashMap/LRU): comment của snippet/code nói `get("A")` làm "B bi xoa neu qua n" và dòng gán boolean gắn với override — sai: `get` chỉ đưa A về cuối, không tự xoá; entry cũ nhất chỉ bị xoá ở lần `put` tiếp theo khi `removeEldestEntry` (ghi đè trong subclass) trả `true`. Đã sửa comment cho đúng cơ chế này.
- `lesson-collections-023` (mục 7, bảng tập đồng bộ): bỏ "(segments/bucket)" — segments là cơ chế trước Java 8; từ Java 8 `ConcurrentHashMap` tranh chấp theo bucket.
- `lesson-collections-023` (markup): `***Dau tien:***` → `**Dau tien:**` (renderer chỉ hỗ trợ `**bold**`); `{{ConcurrentHashMap<String, UserProfile>>}}` → `{{ConcurrentHashMap<String, UserProfile>}}` (thừa dấu `>`).
- `lesson-collections-023` (check, câu TreeMap null): phương án D "Phan tu null" trùng nghĩa với đáp án B "Khoa null" (cả hai đều bị cấm mặc định → hai đáp án đúng) — đổi D thành "Khoa co Comparator" (được phép, sai rõ ràng), giữ nguyên đáp án B.

Đã kiểm chứng bằng JDK 17 trên máy: `get` trong LinkedHashMap access-order khi đang duyệt gây CME (nội dung được giữ), TreeMap với comparator ngược hai chiều, quy tắc null của WeakHashMap/IdentityHashMap/EnumMap/TreeMap — khớp với các sửa trên.

Nghiệm thu: `node scripts/validate.js` → OK (các cảnh báo path/related-index/search-index cũ từ nội dung chưa commit khác trong worktree dùng chung, không thuộc file này); `node scripts/test-lessons.js lesson-collections-023` → PASS 8/8; `node scripts/check-owned.js tasks/T3712R-review.md` → OK. Không chạy git commit/push.
