# T4803 — Màn chơi thật: viết steps cho 8 bài đầu track core

Status: DONE
Agent: claude
After: T4802
Owns: `js/data/steps-core.js`

Thuộc dự án "Học như chơi game" (plan `docs/superpowers/plans/2026-12-31-game-learning.md`, Task 13; schema ở AGENTS.md mục 19 sau khi T4802 xong).

## Việc cần làm
1. Đọc AGENTS.md mục 19 (schema `window.LESSON_STEPS`, 4 type: predict, order, tapline, blank) và file mẫu `js/data/steps-core.js`.
2. Lấy 8 bài đầu của track core (theo `order`) **chưa có step** trong `js/data/steps-core.js`. Đọc từng bài: `node scripts/qtool.js show js/data/lessons-core.js <id>` (không đọc cả file).
3. Mỗi bài viết 2–6 step, gắn vào các mục `###` **chưa có câu kiểm tra (check) nói về nội dung đó**; `heading` chép nguyên văn dòng `###` (bỏ "### ").
4. Cả task phải có đủ 4 type. Đáp án `predict` rải đều 0–3. `explain` giải thích vì sao đúng và vì sao phương án sai là sai.
5. Code trong step đúng Java 17. Đoạn `predict` (đoán output) phải chạy thử bằng `"/c/Program Files/Java/jdk-17/bin/java"` (file tạm trong `.tmp/`) và ghi output thật.

## Luật
- Đọc AGENTS.md trước. Viết tiếng Việt CÓ DẤU, thuật ngữ giữ tiếng Anh. Không lẫn chữ Trung/Nhật/Hàn.
- Chỉ sửa `js/data/steps-core.js` (tạo mới nếu chưa có, theo mẫu steps-core.js). Không sửa lessons-*.js.
- Không backtick, không `${` trong template literal.

## Nghiệm thu
`node --check js/data/steps-core.js`; `node scripts/validate.js` → `OK — không có lỗi.` (không có cảnh báo heading mồ côi cho step của bạn); `node scripts/check-owned.js tasks/T4803-steps-core-1.md` → `check-owned: OK`. KHÔNG commit.
Xong: `Status: DONE` + Notes liệt kê bài và số step mỗi type.

## Notes
- Thêm 36 step (step-core-003 .. step-core-038) cho 8 bài lesson-core-002 .. lesson-core-009; giữ nguyên step-core-001/002 của lesson-core-001.
- Theo type: predict 13, blank 8, tapline 8, order 7. Đáp án predict: 0 = 3, 1 = 4, 2 = 3, 3 = 3 (cao nhất 31%).
- Theo bài:
  - lesson-core-002 (Generics/PECS): 4 step, gồm predict 2, blank 1, tapline 1
  - lesson-core-003 (Immutable/defensive copy): 5 step, gồm predict 2, order 1, blank 1, tapline 1
  - lesson-core-004 (BigDecimal): 3 step, gồm predict 2, order 1
  - lesson-core-005 (String/StringBuilder): 4 step, gồm predict 1, order 1, blank 1, tapline 1
  - lesson-core-006 (equals/hashCode/compareTo): 5 step, gồm predict 1, order 1, blank 2, tapline 1
  - lesson-core-007 (exception trong service): 5 step, gồm predict 1, order 1, blank 1, tapline 2
  - lesson-core-008 (record/sealed): 5 step, gồm predict 2, order 1, blank 1, tapline 1
  - lesson-core-009 (Optional/null): 5 step, gồm predict 2, order 1, blank 1, tapline 1
- Step gắn vào các mục ### chưa có câu check nói về nội dung đó; heading chép nguyên văn, check-steps không cảnh báo heading mồ côi.
- 13 đoạn predict đều biên dịch và chạy bằng JDK 17; phương án đúng là output thật. Thứ tự stack trace ở step-core-025 cũng lấy từ output thật.
- Kiểm tra: node --check OK; node scripts/validate.js in OK — không có lỗi. (cảnh báo search-index.js cũ có từ trước, không liên quan steps); check-owned: OK.
- Đề xuất sửa nội dung bài học (file không thuộc task này): (1) lesson-core-007, mục try-with-resources ghi e.addSuppressed(e) ném IllegalStateException; JDK 17 thật ra ném IllegalArgumentException("Self-suppression not permitted") (Throwable.java:1072). (2) lesson-core-008, sơ đồ seq ghi mã lỗi 51 là thẻ hết hạn; theo ISO 8583, 51 là không đủ số dư, thẻ hết hạn là 54. Step-core-031 cố ý không nêu mã cụ thể.
- 2027-01-01 integrator: viết + review đối kháng (workflow Claude), kiểm lại toàn bộ trong bản gộp: node --check, test-play 53/53 (cả TZ=America/New_York), test-game 32, test-sync 26, check-steps OK, validate OK, check-budget OK; predict chạy lại bằng JDK 17 29/29 khớp; UI #/play kiểm trình duyệt 360 tối + 1280 sáng, 0 lỗi console.
Reviewed-by: Claude adversarial review + integrator browser QA
