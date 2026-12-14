# T3694 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-061 core-062 core-063 core-064 core-065 core-066 core-067 core-068 core-069 core-070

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3694-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-061 | Trả lời mẫu khi phỏng vấn ~75 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm chi tiết UI hiển thị, validation, ICU4J BreakIterator |
| core-062 | Trả lời mẫu khi phỏng vấn ~80 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm streaming file lớn, ICU4J CharsetDetector |
| core-063 | Trả lời mẫu khi phỏng vấn ~80 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm ThreadLocal<StringBuilder>, setLength(0), handle/exceptionally/whenComplete phân biệt |
| core-064 | Trả lời mẫu khi phỏng vấn ~90 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm Lombok @EqualsAndHashCode(of=...), canEqual, UUID constructor |
| core-065 | Trả lời mẫu khi phỏng vấn ~70 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm Map.copyOf, defensive copy đệ quy, getter trả field unmodifiable |
| core-066 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm ví dụ locale/role/URL mặc định, đo heap sau GC & tần suất full GC |
| core-067 | Trả lời mẫu khi phỏng vấn ~85 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm phân biệt handle/exceptionally/whenComplete, tránh join() |
| core-068 | Trả lời mẫu khi phỏng vấn ~50 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm TypeReference/TypeToken ví dụ, PECS, Generic bậc 3-4 = thiếu Domain Object |
| core-069 | Trả lời mẫu khi phỏng vấn ~90 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm readObject/readResolve/validateObject, migrate Protobuf/Avro schema, Jackson default typing |
| core-070 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150-220) | Mở rộng thành ~180 từ: thêm constructor double kế thừa sai sót IEEE 754, DECIMAL(19,4) DB, cùng scale app/DB |
Reviewed-by: kilo (T3694R)
