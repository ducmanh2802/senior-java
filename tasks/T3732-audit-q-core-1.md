# T3732 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-091 core-092 core-093 core-094 core-095 core-096 core-097 core-107 core-108 core-109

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3732-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-091 | Gọi String[] là extends Object[]; ví dụ @SafeVarargs dùng Arrays.asList giữ mảng varargs; Ví dụ đời thực merge truyền List<String> lẫn List<Integer> vào cùng một T không biên dịch được | Đổi thành subtype; trả ArrayList mới copy từ varargs; viết lại ví dụ heap pollution qua alias Object[] nhét List<Integer> vào mảng List<String> |
| core-092 | Mô tả cache hashCode thiếu trường hợp hash tính ra đúng 0 | Bổ sung cờ hashIsZero (có ở JDK 17) cho trường hợp hash bằng 0 |
| core-093 | Ví dụ đời thực nhét email thô vào exception message, thông điệp này sẽ vào log | Bỏ email khỏi message, chỉ nêu thao tác findByEmail |
| core-094 | Senior tip gán capture-helper pattern cho Collections.swap của JDK, trong khi JDK xử lý trực tiếp qua biến List<?> nội bộ | Sửa tip: mẫu minh họa của tài liệu Generics Oracle; ghi rõ Collections.swap không dùng nguyên văn helper |
| core-095 | Nói NumberFormat.parse chuỗi 1,5 ở locale dấu chấm sẽ lỗi, thực tế ra 15 âm thầm (kiểm chứng JDK 17); Senior tip dùng new SimpleDateFormat() không tồn tại | Viết lại Bug 3 phân biệt NumberFormat (ra 15) với DateTimeFormatter; đổi thành new SimpleDateFormat(pattern) không truyền Locale |
| core-096 | ChoiceFormat pattern đoạn 1<# tin nhắn ném IllegalArgumentException khi chạy thật và comment output sai; thiếu điều kiện cacheSeconds cho ReloadableResourceBundleMessageSource (mặc định -1 là không tải lại) | Đổi thành 1<{1} tin nhắn, đã chạy thật JDK 17 cho 0/1/5; bổ sung mặc định cacheSeconds=-1 |
| core-097 | Gán khoảng trắng hẹp U+202F cho JDK 11+ và nâng cấp 8 lên 17, thực tế từ JDK 20 (CLDR 42), JDK 17 vẫn space thường U+0020 (kiểm chứng code point); dùng constructor Locale đã deprecated | Sửa mọi mốc sang JDK 20/CLDR 42 và nâng cấp 17 lên 21; đổi sang Locale.forLanguageTag("vi-VN") |
| core-107 | Nói G1 quét String sau young GC sai thời điểm; ngưỡng heap cứng hơn 4-8 GB không có cơ sở | Sửa thành trong young GC khi evacuation và đủ ngưỡng tuổi; bỏ ngưỡng GB, khuyên đo bằng JFR event StringDeduplicationStatistics |
| core-108 | không lỗi | Không sửa; đã kiểm tra quy tắc rollback mặc định của @Transactional, giữ cause, ControllerAdvice; Trả lời mẫu 200 từ |
| core-109 | maxOf trả Optional từ stream của ? extends T không biên dịch được (Optional của capture); mô tả Collections.sort nhận List<? super T> sai chữ ký; gọi capture helper là mẫu chuẩn của JDK | Thêm .map(v -> v) đóng gói capture về T, đã javac và chạy thật; sửa chữ ký sort(List<T>, Comparator<? super T>); bỏ gán cho JDK, nêu Collections.swap xử lý trực tiếp qua List<?> |

Số đếm từ mục Trả lời mẫu khi phỏng vấn sau sửa: core-091 174, core-092 186, core-093 189, core-094 197, core-095 186, core-096 197, core-097 167, core-107 212, core-108 200, core-109 160 từ — đều trong khoảng 150–220. Tổng số object q-java.js không đổi (285). Đã chạy node --check, build-light-index, validate OK và check-owned OK.
Reviewed-by: kilo (T3732R)
