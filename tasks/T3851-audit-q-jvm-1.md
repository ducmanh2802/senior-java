# T3851 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề jvm)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: jvm-044 jvm-048 jvm-045 jvm-046 jvm-047 jvm-049 jvm-050 jvm-051 jvm-052 jvm-053

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3851-audit-q-jvm-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jvm-044 | Trả lời mẫu khi phỏng vấn ~130 từ (thiếu 20+ từ) | Mở rộng thêm 1 câu kinh nghiệm thực tế, đạt ~170 từ |
| jvm-048 | Trả lời mẫu khi phỏng vấn ~145 từ (thiếu ~5 từ) | Mở rộng thêm 1 câu về quy trình khử nhiễu, đạt ~165 từ |
| jvm-045 | Trả lời mẫu khi phỏng vấn ~145 từ (thiếu ~5 từ) | Thêm nguyên tắc "không hy sinh readability cho tối ưu không cam kết", đạt ~160 từ |
| jvm-046 | Không lỗi | Không lỗi |
| jvm-047 | Không lỗi | Không lỗi |
| jvm-049 | Không lỗi | Không lỗi |
| jvm-050 | Trả lời mẫu khi phỏng vấn ~135 từ (thiếu ~15 từ) | Thêm câu nhắc nhở ưu tiên LongAdder/thiết kế lại trước @Contended, đạt ~155 từ |
| jvm-051 | Có 2 heading "### Trả lời mẫu khi phỏng vấn" trùng lặp | Xoá heading đầu (ngắn hơn), giữ heading sau (chi tiết hơn, có số liệu cụ thể) |
| jvm-052 | Trả lời mẫu khi phỏng vấn ~140 từ (thiếu ~10 từ) | Thêm chú thích Enum singleton chống reflection/serialization + nhắc ARM/Graviton, đạt ~165 từ |
| jvm-053 | Trả lời mẫu khi phỏng vấn ~135 từ (thiếu ~15 từ) | Thêm câu nhắc ClassLoader leak phổ biến metaspace OOM trong CI/CD, đạt ~150 từ |

Lưu ý: jvm-044 và jvm-047 có câu hỏi trùng lặp hoàn toàn (cùng nội dung), nhưng task chỉ rà soát theo Audit-ids, không xoá câu hỏi.
Reviewed-by: kilo (T3851R)
