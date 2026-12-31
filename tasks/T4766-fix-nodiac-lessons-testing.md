# T4766 — Viết lại bài học không dấu trong lessons-testing.js (lesson-testing-033, lesson-testing-034)

Status: DONE
Agent: kilo
Owns: `js/data/lessons-testing.js`

Hai bài dưới đây (commit HEAD) viết tiếng Việt **gần như không dấu**, có nhiều cụm sai nghĩa do bỏ dấu (ví dụ "Dat ky mong tuong tac", "Khac dinh email gui dung mot lan", "Cai dat thap nhung don gian hon"):

- lesson-testing-033
- lesson-testing-034

Viết lại với dấu đầy đủ: **title, goals, body, prompt/hints/explain của exercises, check (q, options, explain)**. **Giữ nguyên** id, track, order, level, minutes, related, tags, toàn bộ code Java (starter, tests, reference), đáp án `answer` của check. Tên test trong code Java (PASS/FAIL) giữ ASCII như cũ.

Tìm dòng không dấu: `node scripts/find-nodiac.js js/data/lessons-testing.js` (sau khi sửa, 2 id trên không còn dòng nào ngoài code Java).

## Luật
- Đọc AGENTS.md trước (mục 5, 6, 12).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**. Không lẫn chữ Trung/Nhật/Hàn.
- **Chỉ sửa 2 id được liệt kê** (không đổi id, không xoá mục, không sửa bài khác, không sửa file khác). Đếm số bài trước/sau phải bằng nhau.
- Không backtick, không `${` trong nội dung template literal.
- Kiến thức phải ĐÚNG (JUnit 5, Mockito 5, Spring Boot 3.x/4.x). Gặp câu sai kỹ thuật thì sửa cho đúng và ghi Notes.
- Nên dùng `node scripts/qtool.js show js/data/lessons-testing.js <id>` để đọc. File tạm đặt trong `.tmp/`.

## Nghiệm thu
`node --check js/data/lessons-testing.js`; `node scripts/test-lessons.js lesson-testing-033` và `node scripts/test-lessons.js lesson-testing-034` vẫn pass (reference pass hết, starter không pass hết); `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4766-fix-nodiac-lessons-testing.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi các chỗ đã sửa nghĩa (ngoài thêm dấu) nếu có.

## Notes
- Claude 31/12/2026: tạo task sau khi khôi phục T4687 (writer phát hiện 034 không dấu; find-nodiac cho thấy 033 cũng vậy: 43–44 dòng mỗi bài).
- T4766: Viết lại 033/034 với đầy đủ dấu. check-owned: OK. starter/tests/reference Java giữ nguyên (xác minh qua patcher). test-lessons pass (033: 4/4, 034: 7/7). validate.js không in OK do lỗi cú pháp sẵn có ở js/data/quiz.js:8235 (ngoài phạm vi task). build-light-index.js không chạy được do cùng lỗi quiz.js. find-nodiac: 033 còn 2 dòng trong Java code (starter/reference), 034 sạch.
- Ghi chú kỹ thuật: 033 bài test đếm findByIdCalls gồm cả lần test tự gọi repo.findById(...) để đọc kết quả (test thành công assert findByIdCalls == 2), nên explain được làm rõ rằng service gọi 1 lần và test tự kiểm tra cộng thêm 1. Không sửa Java/test theo yêu cầu task.
Reviewed-by: opencode (T4766R)
