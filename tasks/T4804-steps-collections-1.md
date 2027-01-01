# T4804 — Màn chơi thật: viết steps cho 8 bài đầu track collections

Status: DONE
Agent: kilo
After: T4802
Owns: `js/data/steps-collections.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track collections (theo `order`) **chưa có step** trong `js/data/steps-collections.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-collections.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-collections.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-collections.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4804-steps-collections-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes

Viết 25 step cho 8 bài đầu (lesson-collections-001..008), mỗi bài 3–4 step, chỉ gắn vào các mục `###` chưa có check; heading chép nguyên văn.

| Bài | Step | Loại |
|---|---|---|
| 001 HashMap từ bên trong | 001 predict, 002 order, 003 blank | predict 1, order 1, blank 1 |
| 002 ArrayList từ bên trong | 004 tapline, 005 order, 006 predict | tapline 1, order 1, predict 1 |
| 003 ConcurrentHashMap | 007 order, 008 blank, 009 tapline | order 1, blank 1, tapline 1 |
| 004 TreeMap và NavigableMap | 010 predict, 011 order, 012 tapline | predict 1, order 1, tapline 1 |
| 005 PriorityQueue và ArrayDeque | 013 order, 014 predict, 015 tapline | order 1, predict 1, tapline 1 |
| 006 Iterator từ bên trong | 016 predict, 017 tapline, 018 blank, 019 order | predict 1, tapline 1, blank 1, order 1 |
| 007 Sắp xếp trong Java | 020 order, 021 predict, 022 tapline | order 1, predict 1, tapline 1 |
| 008 Tự cài HashMap nhỏ | 023 order, 024 blank, 025 predict | order 1, blank 1, predict 1 |

Tổng: predict 7, order 8, tapline 6, blank 4 (đủ 4 type); predict answer rải 0:2, 1:2, 2:2, 3:1. 012 dùng mục "Lỗi production hay gặp" (null key), 015/022 dùng "Cửa sổ trượt"/"Sort rồi phân trang" — cả hai đều chưa có check.

Đã kiểm:
- `node --check js/data/steps-collections.js` OK.
- `node scripts/check-steps.js` → OK; không cảnh báo heading mồ côi. Có 16 WARN `id không tăng` cho step-collections-001..016 vì checker so số suffix toàn cục (không phân biệt track) với step của track khác đang nạp trước (chúng ở 001..016); id trong file tăng dần 001→025 và dữ liệu không lỗi — chỉ là nhiễu của checker khi nhiều track chạy song song.
- Chạy thật JDK 17 (`C:/Program Files/Java/jdk-17/bin/java.exe`) cho 11 snippet predict/blank: output khớp đáp án (001 "2 2", 003 "10", 006 "10", 008 "1", 010 "10 70 c", 014 "a 2", 016 "[4, 8]", 018 "[b, c]", 021 "1", 024 "4", 025 "null 2"). 6 tapline compile được; 012 ném NPE đúng dòng 7 (`TreeMap.put` null), 015 buggy in `[9, 9]` vs fixed `[9, 2]`, 017 ném `IllegalStateException` ở dòng 8, 004/009/022 compile và dòng `bad` đúng.
- `node scripts/validate.js` → `OK — không có lỗi.` (có cảnh báo `search-index.js` đã cũ do track khác, không thuộc file này).
- `node scripts/check-owned.js tasks/T4804-steps-collections-1.md` → `check-owned: OK (js/data/steps-collections.js)`.
- `node scripts/build-light-index.js` đã chạy (check-owned yêu cầu) nên `js/data/index-light.js` được sinh lại — artifact sinh ra, có thể gộp nội dung track khác đang cộng tác; không commit, không sửa file nào ngoài file owned.
Reviewed-by: verify-only (code/UI task)
