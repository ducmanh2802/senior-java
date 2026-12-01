# T3034 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track jvm

Status: DONE
Agent: kilo
Owns: `js/data/lessons-jvm.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-jvm.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-jvm.js`.
- Nghiệm thu: `node --check js/data/lessons-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Da them/thay 7 so do ~~~flow trong 7 bai hoc track jvm (file js/data/lessons-jvm.js):
1. lesson-jvm-004: thay ASCII cay GC root (line ~1067) bang flow do duong dan GC root -> HashMap -> Node[] -> Node -> Order
2. lesson-jvm-006: thay ASCII bieu do live set tang (line ~1838) bang flow Pause Full -> Live set -> Heap -> LEAK
3. lesson-jvm-028: thay ASCII code + ket qua negative caching (line ~7398) bang flow Request -> Cache chua key? -> Miss -> put(null) -> Entry -> OOM
4. lesson-jvm-029: thay ASCII deadlock dump t1/t2/t3 (line ~7752) bang flow do do thi cho khoa t1<->t2 deadlock, t3 tranh chapon
5. lesson-jvm-033: thay ASCII deadlock Thread-A/Thread-B (line ~9084) bang flow circular wait Thread-A giu L2 cho L1, Thread-B giu L1 cho L2
6. lesson-jvm-027: thay ASCII top/jstack ket hop (line ~7085) bang flow top -H -> doi hex -> tim nid -> frame lap lai -> sua
7. lesson-jvm-031: them moi flow luong pool can ket noi HikariCP (line ~8455): Request -> getConnection -> ConcurrentBag.borrow -> park -> ket noi tra ve -> tiep xu ly

Tat ca ~~~flow duoc dat dir: TB, so node <= 12, nhan <= 40 ky tu, co title:. 
node --check js/data/lessons-jvm.js -> OK.
node scripts/validate.js -> OK — khong co loi.
node scripts/build-light-index.js bi loi tai sd-problems.js (loi cu, khong lien quan den file nay).
Reviewed-by: kilo (T3034R)
