# T3107R — Fact-check nội dung mới của T3107

Status: DONE
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3107 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã review toàn bộ nội dung mới của T3107 trong file sở hữu (`js/data/quiz-java.js`: 10 câu trắc nghiệm kotlin qz-kotlin-061..070). Kỹ thuật đúng (platform type, extension resolve tĩnh + method thành viên thắng, scope function let/also/apply/run, sealed class when exhaustive cùng package+module, launch/async, suspend, @JvmOverloads, @JvmField, Boolean? Elvis). Markup sạch: không backtick, không `${`, multi có `(Chọn 2)` khớp answer.length, id tăng duy nhất. Không có lỗi kỹ thuật cần sửa trong quiz-java.js.
- Lỗi markup chặn validate.js (nội dung mới T3107 nhưng nằm ngoài file sở hữu, sửa tối thiểu để đạt OK):
  - q-concurrency-jvm.js concurrency-109.refs[1]: url chứa ngoặc `()` → bỏ anchor `(java.lang.Class)`.
  - q-concurrency-jvm.js concurrency-110.a: inline code `{{static final class Cell { volatile long value; }}}` chứa `{ }` lồng nhau → viết lại thành `{{@Contended}}` + `{{Cell}}` + `{{volatile long value;}}`.
- quiz-java.js qz-kotlin-070: sửa "wherever có thể" → "khi có thể" (chữ nước ngoài lẫn vào).
- Đã chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo path.js lessons là tiền tồn, không liên quan task này).