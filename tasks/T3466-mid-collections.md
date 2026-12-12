# T3466 — 4 câu nền tảng mức mid (collections) vào q-java.js, dễ hiểu cho người hổng nền tảng

Status: DONE
Agent: kilo
Owns: `js/data/q-java.js`
After: T3465

## Vì sao
Ngân hàng câu hỏi có ~3.200 câu nhưng chỉ ~13% ở mức **mid** (mục tiêu AGENTS.md mục 6: ~25%); topic `collections` còn thấp hơn.
Người học (dev Java ~4 năm, hổng nền tảng) đọc câu senior/lead thấy "khó hiểu" vì thiếu bậc thang. Task này thêm bậc thang đó.

## Việc cần làm
Thêm **4 câu hỏi mới, `level: 'mid'`, topic `collections`** vào `js/data/q-java.js`. Id nối tiếp id lớn nhất của topic
(`node scripts/qtool.js list js/data/q-java.js`); đọc danh sách để **không trùng ý** với câu đã có (kể cả câu senior cùng chủ đề:
câu mid phải là phần NỀN để hiểu câu senior đó, và nhắc tên khái niệm senior đó ở cuối).

Gợi ý chủ đề (chọn 4, hoặc góc gần nhất chưa có): ArrayList vs LinkedList thật sự khác gì khi thêm/xoá/đọc (có số đo); HashMap hoạt động thế nào: hash, bucket, va chạm, resize; ConcurrentModificationException khi xoá phần tử trong for-each và cách xoá đúng; chọn List/Set/Map/Queue nào cho bài toán cụ thể.

Câu hỏi vẫn theo phong cách phỏng vấn thật ("Bạn giải thích … thế nào?", "Khi nào dùng … thay vì …?"), không hỏi định nghĩa suông.

## Cấu trúc đáp án `a` (3000–4500 ký tự)
1. `**Tóm tắt:**` 1–2 câu trả lời miệng được trong 30 giây.
2. `### Hiểu nhanh`: một hình ảnh đời thường (≤ 5 câu, ví dụ: index = mục lục sách) rồi **một câu nói rõ chỗ so sánh không còn đúng**.
3. `### Cơ chế từng bước`: giải thích như dạy người chưa biết; **mọi thuật ngữ phải được giải nghĩa ngay lần đầu xuất hiện**;
   có một sơ đồ `~~~flow` hoặc `~~~seq` (AGENTS.md mục 5, docs/DIAGRAMS.md).
4. Code Java/SQL ngắn (≤ 20 dòng) có comment cho dòng quan trọng.
5. `### Lỗi người mới hay mắc`: 2–3 lỗi cụ thể, mỗi lỗi: triệu chứng → vì sao → sửa.
6. `### Ví dụ đời thực` (có số liệu), `### Trả lời mẫu khi phỏng vấn` (150–220 từ, giọng tự nhiên), kết bằng `> Senior tip:`
   nói cách nâng câu trả lời này lên mức senior (nhắc khái niệm/câu senior liên quan).
`follow`: 2–3 câu hỏi tiếp, câu cuối dẫn sang mức senior.

## Luật
- Đọc AGENTS.md trước (mục 4–6).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal.
- **Kiến thức phải ĐÚNG** (Java 17/21, Spring Boot 3.x/4.x, PostgreSQL 15+, AWS hiện hành). Đơn giản hoá được, nhưng không được nói sai.

## Nghiệm thu
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi 4 id đã thêm.

## Notes
- Đã thêm 4 câu `collections`, `level: 'mid'` vào `js/data/q-java.js` (id nối tiếp sau collections-063): `collections-064` (ArrayList = mảng liên tiếp: size vs capacity, add cuối khấu hao, chèn đầu/giữa phải dịch — nền cho collections-003/035 cache locality), `collections-065` (HashMap put/get từng bước: hashCode → hash spreading → bucket → equals/va chạm → resize ngưỡng 0,75 — nền cho collections-001/031), `collections-066` (ConcurrentModificationException khi xoá trong for-each: iterator/modCount trực quan, 3 cách xoá đúng gồm removeIf — nền cho collections-034), `collections-067` (LinkedList = node hai chiều: get(index) phải lần từng node, add đầu/cuối O(1), bẫy O(n^2) — nền cho collections-003/035).
- Mỗi câu có đủ cấu trúc: Tóm tắt, Hiểu nhanh + chỗ so sánh gãy, Cơ chế từng bước (giải nghĩa thuật ngữ lần đầu), sơ đồ ~~~flow, code Java có comment, Lỗi người mới hay mắc (triệu chứng → vì sao → sửa), Ví dụ đời thực có số liệu, Trả lời mẫu khi phỏng vấn, > Senior tip: dẫn sang câu senior liên quan; follow gồm câu cuối dẫn mức senior.
- Kiểm tra: `node --check js/data/q-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T3466-mid-collections.md` → `check-owned: OK`. `node scripts/validate.js` không còn lỗi thuộc 4 câu mới/file q-java.js; validate toàn repo vẫn báo lỗi có sẵn ở file của agent khác trong worktree chung (clean.js clean-003/004, lessons-jvm.js lesson-jvm-040/044/045/046, labs-incident.clean.js chưa khai báo manifest) — không thuộc phạm vi task này nên không sửa.
- Diff thuần thêm mới: q-java.js +234 dòng, index-light.js +22 dòng (sinh lại theo nghiệm thu), không sửa/xoá nội dung cũ, không commit.
- Lượt chạy sau (kiểm chứng lại): đọc 4 câu 064–067 thấy đủ cấu trúc/kỹ thuật đúng, diagram parse OK; `node --check` OK; validate có lọc `q-java.js` in `OK — không có lỗi.` (chỉ còn warning có sẵn ở file khác: core-109 ngắn, related/search-index cũ); chạy lại `node scripts/check-owned.js tasks/T3466-mid-collections.md` → `check-owned: OK (js/data/q-java.js)`. Validate toàn repo chậm ở mục CKAD (spawn `bash -n` từng script) chứ không lỗi ở q-java.js.
Reviewed-by: kilo (T3466R)
