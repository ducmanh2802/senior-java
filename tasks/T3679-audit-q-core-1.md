# T3679 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-051 core-052 core-053 core-054 core-055 core-056 core-057 core-058 core-059 core-060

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3679-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-051 | Trả lời mẫu 98 từ (dưới 150); flatMap(Optional::stream) ghi Java 8 (thực tế Java 9); dòng Jackson nêu sai SerializationFeature.WRITE_SINGLE_ELEM_ARRAYS_UNWRAPPED; thừa dấu ngoặc trong List&lt;Optional&lt;User&gt;&gt; | Sửa thành Java 9, thay bằng đăng ký module JDK8 của Jackson, sửa ngoặc, mở rộng Trả lời mẫu lên 202 từ |
| core-052 | Trả lời mẫu 96 từ; hierarchy mẫu thiếu DataAccessException được dùng ở ví dụ wrap | Bổ sung DataAccessException (unchecked) vào hierarchy, mở rộng Trả lời mẫu lên 204 từ |
| core-053 | Trả lời mẫu 107 từ; equals trong snippet đầu thiếu public; câu hashCode chỉ dùng field cha gây hiểu lầm vi phạm contract | Thêm public cho hai equals, sửa diễn đạt (chỉ tăng va chạm, không sai kết quả), mở rộng Trả lời mẫu lên 201 từ |
| core-054 | Trả lời mẫu 91 từ; bảng xếp Hibernate Validator/SpringDoc vào annotation processor compile-time | Xếp lại hai thư viện vào hàng quét metadata runtime bằng reflection, mở rộng Trả lời mẫu lên 199 từ |
| core-055 | Trả lời mẫu 87 từ; heading "và.format" và "Biên pháp"; nói Externalizable không phụ thuộc serialVersionUID | Sửa heading thành "và định dạng"/"Biện pháp", nêu rõ Externalizable vẫn cần serialVersionUID và không tự an toàn, mở rộng Trả lời mẫu lên 188 từ |
| core-056 | Trả lời mẫu đúng 150 từ (sát ngưỡng); "chuỗiUnique", "Équipe"; follow hỏi "OOS Metaspace" sai cơ chế | Sửa chính tả/thuật ngữ, follow thành OutOfMemoryError trên heap, mở rộng Trả lời mẫu lên 191 từ |
| core-057 | Trả lời mẫu 134 từ; "sai số lúmenes", "đơn/ch tháng", "Équipe"; ví dụ thuế 100.000 đồng làm tròn thành 8.00 lẫn đơn vị | Sửa các cụm lỗi, ví dụ thành 8000.00 scale 2, làm rõ bẫy HashSet khác scale, mở rộng Trả lời mẫu lên 196 từ |
| core-058 | Trả lời mẫu 82 từ; mô tả hash sentinel bỏ qua trường hợp hash thật bằng 0 của chuỗi không rỗng | Bổ sung trường hợp U+0000 và cờ hashIsZero (cả thân bài và Trả lời mẫu), mở rộng Trả lời mẫu lên 188 từ |
| core-059 | Trả lời mẫu 88 từ; pitfall nói chung tiếng Việt có dấu đều &gt; U+00FF gây hiểu lầm | Dẫn chứng cụ thể ữ U+1EEF, mở rộng Trả lời mẫu lên 196 từ về cách đọc heap dump bằng MAT |
| core-060 | Trả lời mẫu 86 từ | Mở rộng Trả lời mẫu lên 197 từ (recipe/BootstrapMethods, chi phí bậc hai trong vòng lặp); không lỗi kỹ thuật khác |
Reviewed-by: kilo (T3679R)
