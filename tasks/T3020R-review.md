# T3020R — Fact-check nội dung mới của T3020

Status: DONE
Agent: opencode
Owns: `js/core/diagram.js`, `js/core/app.js`, `css/base.css`, `scripts/validate.js`, `AGENTS.md`, `docs/DIAGRAMS.md`, `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3020 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa trong `js/data/lessons-collections.js` (nội dung mới T3020: lesson-collections-019, lesson-collections-020):

1. lesson-collections-020, check Q3 explain: `{{next()}}/{{hasNext}}` → `{{next()}}`. `ArrayList.Itr.hasNext()` KHÔNG gọi checkForComodification; chỉ `next()` mới so sánh modCount. Sai kiến thức về cơ chế fail-fast.

2. lesson-collections-019, tests: `throwsIse(() -> r.book(9_00, 10_00))` → `throwsIse(() -> r.book(540, 600))`. Trong Java `9_00` = 900 (không phải 540/09:00); `book(900,1000)` không chồng với {540:600} nên không ném exception — test sẽ fail.

3. lesson-collections-019, tests: `eq(720L, r.nextFreeSlot(30, 690))` → `eq(690L, r.nextFreeSlot(30, 690))`. [690,720) trống giữa cuộc họp 540-600 và 1100-1200, nên earliest slot >= 690 là 690, không phải 720.

Không có lỗi kiến thức khác trong hai bài mới (markup OK, không backtick, không `${`, Java 17-compatible).

Xác minh:
- `node --check js/data/lessons-collections.js` → OK.
- Java reference của lesson-019 pass 7/7 test; lesson-020 pass 9/9 test (biên dịch `--release 17`, chạy thực).

BLOCKER — validate.js chưa OK do file KHÔNG thuộc task này:
- `node scripts/validate.js` exit 1: `lessons-jpa.js: lỗi cú pháp: Unexpected token ']'` (file của T3009R, đã có ở working tree, không phải do T3020; theo AGENTS.md luật 3 không được sửa file không sở hữu).
- `node scripts/build-light-index.js` cũng crash trên `q-system-design.js` (lỗi cú pháp, file của task khác) nên `index-light.js` chưa rebuild được.
