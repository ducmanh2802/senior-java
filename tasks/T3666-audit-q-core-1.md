# T3666 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-041 core-042 core-043 core-044 core-045 core-046 core-047 core-048 core-049 core-050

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3666-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-041 | Không lỗi | Không sửa nội dung |
| core-042 | Không lỗi | Không sửa nội dung |
| core-043 | Không lỗi | Không sửa nội dung |
| core-044 | Không lỗi | Không sửa nội dung |
| core-045 | Chữ "chỉ khoá từng method" dễ hiểu nhầm là khoá cả chuỗi thao tác | Đổi thành "chỉ đồng bộ từng method" |
| core-046 | Câu về cache khiến hiểu nhầm Double có cache nhỏ; phần Trả lời mẫu 144 từ (dưới 150) | Sửa thành Long cache -128 đến 127 như Integer, Double và Float không có cache tương tự; thêm câu kiểm tra wrapper null khi unboxing, đạt 176 từ |
| core-047 | Phần Trả lời mẫu ở bản HEAD dưới 150 từ | Thêm câu chốt về warmup, fork, Blackhole.consume và so sánh allocation, đạt 168 từ |
| core-048 | Phần Trả lời mẫu 144 từ (dưới 150) | Thêm câu về allocation site chiếm tỷ trọng lớn nhất và lặp lại cùng tải, dữ liệu, cửa sổ đo, đạt 183 từ |
| core-049 | Nói Collections.emptyList() trả List<Object> và cần unchecked cast khi gán vào List<String>; nói varargs với T non-reifiable luôn sinh Object[]; bảng reifiable đặt int vào cột instanceof được; thừa dấu lớn hơn sau các Map<...>; từ rác "khuyết tắc"; phần Trả lời mẫu 143 từ | Sửa emptyList theo kiểu được suy ra từ mục tiêu gán; sửa varargs theo erasure tại call site (String thành String[], List<String> thành List[], code generic chưa cụ thể mới là Object[] hoặc bound); bỏ int khỏi bảng và thêm mảng; bỏ các dấu lớn hơn thừa; đổi "khuyết tắc" thành "khuyết điểm"; thêm câu về generic varargs thoát ra ngoài method, đạt 166 từ |
| core-050 | Pitfall nói Comparator dạng "? extends T" chỉ so sánh đúng T; phần Trả lời mẫu 124 từ (dưới 150) | Sửa thành comparator dạng extends chỉ bảo đảm cho một kiểu con cụ thể của T, không bảo đảm mọi giá trị T; thêm quy tắc đọc/ghi và ví dụ biên List, đạt 180 từ |
Reviewed-by: kilo (T3666R)
