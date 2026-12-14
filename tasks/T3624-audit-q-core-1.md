# T3624 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-001 core-002 core-003 core-004 core-005 core-006 core-007 core-008 core-009 core-010

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3624-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-001 | Công thức tính bucket bỏ bước spread của HashMap; đoạn code mẫu GOOD để method hashCode nằm lơ lửng ngoài class | Thêm bước spread h ^ (h >>> 16) và ghi rõ n là lũy thừa của 2; bọc hashCode vào class UserKeyManual mẫu |
| core-002 | Sơ đồ seq sai chiều ý nghĩa: pool tạo object trên heap, mũi tên intern đi ngược chiều trả kết quả | Vẽ lại các bước theo chiều Code tới pool, Code tới heap và pool trả instance chuẩn cho Code |
| core-003 | không lỗi | không sửa |
| core-004 | Constructor bốn tham số của RuntimeException là protected nhưng văn bản gây hiểu nhầm là dùng trực tiếp được | Ghi rõ lớp con gọi constructor protected đó từ constructor của chính nó |
| core-005 | Token Runtime.halt không đúng API | Sửa thành Runtime.getRuntime().halt(), kèm System.exit() cho thống nhất |
| core-006 | Dòng cuối sơ đồ PECS sai chiều và sai nhãn invariant | Đổi thành List-of-Integer tới List-of-Number với nhãn không được do generic invariant |
| core-007 | Câu về copy mảng diễn đạt lẫn lộn, dễ hiểu ngược vai trò của clone() | Viết lại: phải copy mảng ở cả constructor lẫn getter bằng clone() hoặc Arrays.copyOf |
| core-008 | Khẳng định vô điều kiện inner luôn sinh this$0 và local class luôn giữ outer, thiếu điều kiện về JDK 18 và ngữ cảnh static | Thêm điều kiện chỉ sinh field khi inner dùng tới outer, javac từ JDK 18 bỏ field không dùng; local class được nói rõ là trong instance method |
| core-009 | Liệt kê xoá field vào nhóm thay đổi không tương thích là sai quy tắc tương thích của serialization | Đổi ví dụ không tương thích thành đổi tên class và đổi type field; nêu rõ thêm field nhận giá trị mặc định, field bị loại bị bỏ qua |
| core-010 | không lỗi | không sửa |

Kiểm chứng: node --check đạt, build-light-index đã chạy, validate in OK, check-owned đạt.
Reviewed-by: kilo (T3624R)
