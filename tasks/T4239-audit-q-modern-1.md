# T4239 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề modern)

Status: DONE
Agent: free
Owns: `js/data/q-java.js`
Audit-ids: modern-095 modern-096 modern-097 modern-098 modern-099 modern-100 modern-101 modern-102 modern-103 modern-104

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4239-audit-q-modern-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát 10 id theo đúng danh sách Audit-ids. Chỉ sửa chỗ sai/thiếu; không viết lại, không đổi id, số object/order không đổi (qtool verify).

| id | lỗi | đã sửa |
|---|---|---|
| modern-095 | không lỗi | không đổi (đủ section, Trả lời mẫu 174 từ, markup OK) |
| modern-096 | không lỗi | không đổi (163 từ) |
| modern-097 | không lỗi | không đổi (152 từ) |
| modern-098 | không lỗi | không đổi (164 từ) |
| modern-099 | không lỗi | không đổi (170 từ) |
| modern-100 | không lỗi | không đổi (157 từ) |
| modern-101 | Pitfall sai mặc định: Jackson không ném `MissingPropertyException` khi property thiếu; mặc định thành null/0, chỉ validation bắt được hoặc bật `FAIL_ON_MISSING_CREATOR_PROPERTIES` | sửa đoạn Pitfall đó (Trả lời mẫu 153 từ) |
| modern-102 | Code sai cú pháp Java: `result != null ? result : throw ...` — `throw` không phải expression | đổi thành `if (result == null) throw ...; return result;` (158 từ) |
| modern-103 | Tên API `SequencedMap` viết tắt/incomplete: `sequencedKeySet/Values/EntrySet` → dùng đúng `sequencedKeySet()`, `sequencedValues()`, `sequencedEntrySet()`; Trả lời mẫu 117 từ (dưới 150) | sửa tên API + thêm đoạn lý do không nhận `List` trong chữ ký API (169 từ) |
| modern-104 | Compact constructor gán `this.items` → lỗi biên dịch `cannot assign a value to final variable items`; Trả lời mẫu 143 từ (dưới 150) | đổi thành `items = List.copyOf(items);` (đã biên dịch thử JDK 17) + thêm contract read-only cho projection (176 từ) |

Kiểm tra cuối: `node --check js/data/q-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4239-audit-q-modern-1.md` → `check-owned: OK`; `node scripts/qtool.js check js/data/q-java.js <10 id>` → OK. Không commit; không sửa nội dung file khác (`js/data/index-light.js` chỉ được sinh lại theo lệnh build-light-index trong nghiệm thu).
