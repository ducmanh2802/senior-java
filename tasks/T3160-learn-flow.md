# T3160 — Luồng học: SRS ôn cả bài học/lab/bug, link chéo "Học bài này" / "Luyện lab", tìm kiếm bài học

Status: DONE
Agent: claude
Owns: `js/core/app.js`, `js/views/learn.js`, `css/views/learn.css`, `js/views/bank.js`, `css/views/bank.css`, `js/views/labs.js`, `css/views/labs.css`, `js/views/bugs.js`, `css/views/bugs.css`, `js/views/flash.js`, `css/views/flash.css`, `scripts/build-related-index.js`, `js/data/related-index.js`, `js/core/data-manifest.js`, `scripts/validate.js`

Từ docs/AUDIT.md mục 8, 9, 10.

## Notes

- **SRS (#9)**: `App.dueItems(opts?)` trả thêm lesson/lab/bug (ngoài question/algo). Mỗi item là bản sao nông + `kind` (`question|algo|lesson|lab|bug`) + `href` (`#/bank/<topic>`, `#/learn/<id>`, `#/labs/<id>`, `#/bugs/<id>`, `#/algo/<id>`). Lesson lấy từ light index; lab/bug từ group nếu đã tải, nếu không thì `DATA_INDEX.labs/bugs`, không có gì thì `{id, title: id}` (không bỏ sót). Id bài tập `lesson-x#n` bị bỏ qua. `opts.kinds` để lọc. Thêm `App.itemHref`, `App.kindOf`, `App.related(id, kinds?)`.
- `#/flash/due`: phần "Bài học, lab, bug, thuật toán đến hạn ôn" là thẻ link (không lật); thẻ câu hỏi giữ nguyên. Chỉ chuyển sang chế độ "thông minh" khi không có câu VÀ không có mục nào khác đến hạn (trước đây check `App.questions()` vốn rỗng trên route flash).
- **Link chéo (#8)**: `scripts/build-related-index.js` → `js/data/related-index.js` (`window.RELATED`, 3184 id, ~206 KB, tối đa 4/id; link `related` 2 chiều + gợi ý theo track/tag dùng IDF). Group `related` trong data-manifest: route learn/labs/bugs await; `#/bank` nạp lười (không vượt budget 800 KB), xong thì điền vào câu đang mở. `validate.js` cảnh báo khi file cũ. Bank: "📘 Học bài này" + "🧪 Luyện" cuối đáp án; learn: câu hỏi từ RELATED gộp vào widget câu hỏi liên quan + "🧪 Lab/bug liên quan"; labs/bugs: "📘 Ôn lý thuyết" + câu hỏi từ RELATED.
- **Tìm kiếm (#10)**: ô tìm ở `#/learn` (không dấu, debounce 150 ms, `/` focus, `Esc` xoá, đếm kết quả) + chip lọc track.
- Đề xuất cho integrator (file không thuộc task): `js/views/dashboard.js` và `js/views/roadmap.js` lọc `!algo-` để đếm "câu hỏi đến hạn", nên giờ đếm cả lesson/lab/bug → nên đổi thành `x.kind === 'question'` (roadmap `dueHtml`, dashboard `buildPlan`/`jobToday`/`jdToday`). Không vỡ, chỉ lệch nhãn số. Chạy lại `node scripts/build-related-index.js` sau khi thêm nội dung.
- Validate: chỉ còn lỗi có sẵn của agent khác ở `quiz-spring.js` (qz-api-079/080 `{{…}}` lồng nhau). check-budget OK.
