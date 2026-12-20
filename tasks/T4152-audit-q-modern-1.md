# T4152 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề modern)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: modern-048 modern-049 modern-050 modern-051 modern-052 modern-053 modern-054 modern-055 modern-056 modern-057

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4152-audit-q-modern-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| modern-048 | không lỗi | — |
| modern-049 | câu trả lời mẫu chạy sát ranh giới dưới 150 từ | bổ sung câu về đo benchmark trước khi bật parallel (150 → 179 từ) |
| modern-050 | không lỗi | — |
| modern-051 | câu trả lời mẫu 144 từ (< 150) | bổ sung câu về unit test từng nhánh switch và kiểm tra lại switch khi refactor record (144 → 177 từ) |
| modern-052 | câu trả lời mẫu 149 từ (< 150) | bổ sung câu về quy ước text block cho chuỗi cố định, giá trị động bind qua PreparedStatement/Jackson (149 → 186 từ) |
| modern-053 | câu trả lời mẫu 135 từ (< 150) | bổ sung câu về API public nhận SequencedCollection và ghi chú Javadoc cho view reversed() (135 → 178 từ) |
| modern-054 | câu trả lời mẫu 94 từ (< 100, bắt buộc phải viết thêm) | viết lại/bổ sung về tách business logic khỏi đoạn duyệt, reversed() tránh copy, Semaphore cho DB, metric p95, cập nhật switch khi thêm sự kiện (94 → 185 từ) |
| modern-055 | "đánh thác", "kỳThrows" chữ vô nghĩa; câu trả lời mẫu 124 từ (< 150) | sửa "đánh giá", "ném IllegalArgumentException"; bổ sung câu về test dữ liệu trùng/null, sort hai lần, comparingInt/comparingLong (124 → 169 từ) |
| modern-056 | "// true (tử tình)" chữ vô nghĩa; câu trả lời mẫu 121 từ (< 150) | sửa "(tình cờ)"; bổ sung câu về static analysis cấm ==, test ID > 127, varargs chỉ khi tần suất gọi thấp (121 → 170 từ) |
| modern-057 | "switch expression exhaustiven" lỗi chữ; câu trả lời mẫu 148 từ (< 150) | sửa "đầy đủ"; bổ sung câu về toolchain Java thống nhất dev/CI và viết test mỗi nhánh (148 → 185 từ) |

Ghi nhớ: chỉ sửa file `js/data/q-java.js`, 10 id trong Audit-ids, số object không đổi. `node --check`, `build-light-index.js`, `validate.js`, `check-owned` đều OK.
Reviewed-by: kilo (T4152R)
