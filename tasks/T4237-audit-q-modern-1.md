# T4237 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề modern)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: modern-085 modern-086 modern-087 modern-088 modern-089 modern-090 modern-091 modern-092 modern-093 modern-094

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4237-audit-q-modern-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| modern-085 | `pollFirstEntry()` được ghi là method của `SequencedMap` (thực ra là `NavigableMap`) | Bỏ `pollFirstEntry()` khỏi danh sách method của `SequencedMap` trong **Tóm tắt:**; giữ `firstEntry()`, `lastEntry()` |
| modern-086 | Không lỗi | — (đủ phần, markup ok, 175 từ) |
| modern-087 | Không lỗi (143 từ Trả lời mẫu, trên ngưỡng 100 từ nên không bắt buộc viết lại) | — (đúng kỹ thuật jdeps/jlink, markup ok) |
| modern-088 | Không lỗi | — (đúng kỹ thuật strong encapsulation/JEP 396/403, 166 từ) |
| modern-089 | Sai kỹ thuật: ghi "Java 25 LTS" — Java 25 KHÔNG phải LTS (Java 21 là LTS, LTS kế tiếp là Java 27/9/2026) | Bỏ "LTS" trong `q` ("Java 25 (9/2025)"), đổi "là LTS kế tiếp" → "là phiên bản kế tiếp" trong **Tóm tắt:** và `### Trả lời mẫu`; giữ nhãn LTS trong phần định nghĩa thuật ngữ và Senior tip (nói chung về upgrade LTS) |
| modern-090 | Không lỗi | — (đúng kỹ thuật JEP 491/JEP 444, JFR, pinning, 173 từ) |
| modern-091 | Sai kỹ thuật: ghi "Java 21 lên Java 25 LTS" và "Java 25 LTS được nhiều nhà cung cấp phát hành" — Java 25 KHÔNG phải LTS | Bỏ "LTS" trong `q` và **Tóm tắt:** ("Java 21 lên Java 25"); sửa Pitfall "Java 25 LTS được" → "Java 25 được"; giữ nhãn LTS ở phần định nghĩa thuật ngữ |
| modern-092 | Không lỗi (130 từ Trả lời mẫu, trên ngưỡng 100 từ nên không bắt buộc viết lại) | — (đúng kỹ thuật record @Embeddable/projection/Hibernate 6.2, markup ok) |
| modern-093 | Không lỗi | — (đúng kỹ thuật sealed interface/pattern switch/exhaustiveness/idempotency, 157 từ) |
| modern-094 | Không lỗi | — (đúng kỹ thuật SequencedCollection/reversed view/getFirst NoSuchElementException, 162 từ) |

Ghi chú: `node --check js/data/q-java.js` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T4237-audit-q-modern-1.md` → `check-owned: OK (js/data/q-java.js)`.
`node scripts/validate.js` hiện vẫn báo LỖI nhưng **toàn bộ là trong `js/data/lessons-api.js` (lesson-api-021/022, do agent khác vừa thêm/sửa)** — không phải file tôi sở hữu, tôi không sửa. `q-java.js` có 0 lỗi.
Reviewed-by: kilo (T4237R)
