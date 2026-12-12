# T3582 — 5 bài học Design Pattern (có sơ đồ + video) vào js/data/lessons-patterns.js

Status: DONE

Added 5 lessons lesson-patterns-001..005 to js/data/lessons-patterns.js with flow/seq diagrams, exercises, checks, refs.
Agent: (free)
Owns: `js/data/lessons-patterns.js`

## Việc cần làm
Đọc AGENTS.md **mục 12, 13, 18** và bài mẫu `lesson-collections-001` (`js/data/lessons-collections.js`). Thêm 5 bài `lesson-patterns-001..005`, `track: 'patterns'`, `order` 1..5. **Tiêu đề bắt đầu bằng tên pattern** để tab `#/clean/patterns` tự gắn link:
1. `Strategy: thay if-else theo loại bằng các thuật toán hoán đổi được` (mid)
2. `Decorator: thêm cache, log, retry mà không sửa class gốc` (mid)
3. `Observer: phát sự kiện cho nhiều bên nghe (ApplicationEvent trong Spring)` (mid)
4. `Template Method: khung cố định, lớp con điền từng bước (JdbcTemplate)` (senior)
5. `Builder: dựng object nhiều tham số, bất biến, dễ đọc` (mid)

Mỗi bài (body ≥ 3000 ký tự), **phải có hình minh hoạ chi tiết**:
- `### Vấn đề`: code "trước" bị smell gì (≤ 20 dòng).
- `### Cấu trúc`: sơ đồ `~~~flow` các vai trò (interface, các implementation, client) — xem docs/DIAGRAMS.md; và `~~~seq` luồng gọi lúc chạy.
- `### Code sau khi áp dụng` (≤ 30 dòng, có comment), `### Trong JDK / Spring` (ví dụ thật: Comparator, InputStream, ApplicationEventPublisher, JdbcTemplate, StringBuilder/Lombok @Builder…), `### Khi nào KHÔNG nên dùng` (over-engineering), bảng trade-off, kết `### Liên hệ phỏng vấn`.
- 1 bài tập Java tự chấm (starter compile được + `UnsupportedOperationException("TODO")`, tests ≥ 3 case, reference pass hết), 3 câu `check`.
- `refs`: 2–4 link, **≥ 1 video YouTube** giải thích đúng pattern đó (ưu tiên kênh hội thảo/giảng dạy uy tín). **Bắt buộc chạy `node scripts/check-links.mjs js/data/lessons-patterns.js`**, đối chiếu tên video thật nó in ra với `title`; link lỗi hoặc không chắc thì bỏ, không đoán ID.

## Kiểm tra
`node scripts/test-lessons.js` (bài patterns pass), `node scripts/check-links.mjs js/data/lessons-patterns.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
