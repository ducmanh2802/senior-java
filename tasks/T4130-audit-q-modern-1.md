# T4130 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề modern)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: modern-027 modern-028 modern-029 modern-030 modern-031 modern-032 modern-033 modern-034 modern-035 modern-037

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4130-audit-q-modern-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Audit 10 id, chỉ sửa chỗ sai/thiếu. Đã chạy: `node --check js/data/q-java.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4130-audit-q-modern-1.md` → `check-owned: OK`.

| id | lỗi | đã sửa |
|---|---|---|
| modern-027 | không lỗi (đáp án 163 từ, đủ mục, đúng kỹ thuật) | không sửa |
| modern-028 | không lỗi (đã đối chiếu: ScopedValue incubator JDK 20 theo JEP 429, JEP 491 ở JDK 24) | không sửa |
| modern-029 | không lỗi (đáp án 168 từ) | không sửa |
| modern-030 | không lỗi (đáp án 189 từ) | không sửa |
| modern-031 | đáp án "Trả lời mẫu" chỉ 147 từ (dưới 150) | thêm 1 câu vào Trả lời mẫu → 201 từ; đã kiểm bằng JDK 21 rằng LinkedHashSet.getLast() O(1), giữ nguyên nội dung cũ |
| modern-032 | bullet "Pattern matching cho primitive còn hạn chế" sai (Java 21 không có pattern primitive); đáp án 140 từ | sửa bullet thành "chỉ reference type, không có pattern cho primitive"; thêm 1 đoạn vào Trả lời mẫu → 205 từ |
| modern-033 | đáp án 113 từ | thêm 1 đoạn (3 câu review preview + lựa chọn formatted/MessageFormat/PreparedStatement) → 190 từ |
| modern-034 | đáp án 126 từ | thêm 1 đoạn (ThreadLocal cho thư viện cũ + không sao chép context tay) → 195 từ |
| modern-035 | bản cũ thiếu mốc JEP: "JDK 23+ mặc định" / "JDK 24 bỏ" không rõ JEP 474 (JDK 23 chuyển mặc định sang generational) và JEP 490 (JDK 24 bỏ non-generational); đáp án 123 từ | đã chuẩn hóa 3 chỗ (Tóm tắt, Cách bật, Trả lời mẫu) nêu đúng JEP 474/490; đã đối chiếu trực tiếp 2 trang JEP; thêm 1 đoạn (allocation rate, cờ GC ngoài code) → 205 từ |
| modern-037 | đáp án 116 từ | thêm 1 đoạn (text block cho SQL + PreparedStatement, fixture snapshot) → 183 từ |

Ghi chú: không đổi id, không thêm/bỏ object, không sửa file ngoài `js/data/q-java.js`; không commit.
Reviewed-by: kilo (T4130R)
