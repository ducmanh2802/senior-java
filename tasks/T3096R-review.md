# T3096R — Fact-check nội dung mới của T3096

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3096 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 bài MỚI của T3096 (lesson-collections-019, lesson-collections-020). Nội dung kỹ thuật ĐÚNG (Map view/removeIf/CME, List.of vs Arrays.asList, subMap IllegalArgumentException, WeakHashMap weak key, IdentityHashMap ==). Chỉ sửa lỗi markup + 1 lỗi kỹ thuật nhỏ:

- lesson-collections-020.body: `{{WeakReference<Du lieu lon>>}` → `{{WeakReference<Du lieu lon>}}` (thiếu 1 dấu `}` đóng inline code).
- lesson-collections-020.body: `{{WeakHashMap<Class<?>, Meta>>>}` → `{{WeakHashMap<Class<?>, Meta>>}}` (tương tự).
- lesson-collections-020.exercises[0].prompt: `{{Map<Node, List<Node>>>}` → `{{Map<Node, List<Node>>}}` (cân bằng `{{`/`}}`).
- lesson-collections-020.exercises[1].prompt: `{{WeakRefCache<K, V>>}` → `{{WeakRefCache<K, V>}}`.
- lesson-collections-020.exercises[1].hints[0]: `{{new WeakHashMap<>>()}` → `{{new WeakHashMap<>()}}`.
- lesson-collections-020.exercises[1].reference: `remove(k)` đổi từ `cache.remove(k) != null` (sai khi value null, mâu thuẫn chính bài học nói null value hợp lệ) sang kiểm tra `containsKey` trước khi xoá; cập nhật hints[1] tương ứng.

Nghiệm thu: `node scripts/test-lessons.js lesson-collections-019` (6/6) và `lesson-collections-020` (3/3 + 4/4) PASS. `node scripts/validate.js` không còn lỗi nào thuộc `lessons-collections.js` (các lỗi còn lại thuộc file khác: q-devops.js, lessons-devops.js, path.js, projects.js, q-concurrency-jvm.js, index-light.js cũ — KHÔNG thuộc quyền sở hữu task này, không tự sửa theo luật 3).
