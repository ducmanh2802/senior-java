# T3649 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-031 core-032 core-033 core-034 core-035 core-036 core-037 core-038 core-039 core-040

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3649-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-031 | không lỗi | không sửa |
| core-032 | Khuyến nghị dùng Hibernate.getClass(o) trong equals mà không nêu tác dụng phụ initialize proxy (phát sinh query hoặc ném lỗi khi session đã đóng) | Bổ sung caveat đó, thêm Hibernate.isInstance (từ 6.2) / getClassLazy (từ 6.3), ưu tiên instanceof cho proxy |
| core-033 | không lỗi | không sửa |
| core-034 | Gọi HALF_EVEN là "chuẩn kế toán" — khẳng định quá mạnh, không áp dụng cho mọi loại báo cáo | Sửa thành: giúp giảm bias khi làm tròn lặp lại và là mặc định của IEEE 754, nhưng chế độ làm tròn phải theo quy định/hợp đồng từng nghiệp vụ |
| core-035 | không lỗi | không sửa |
| core-036 | Nói HotSpot/C2 không áp dụng lock elision như tối ưu đáng tin — sai: C2 có lock elision khi object không thoát toàn cục và vùng lock cân bằng | Sửa đúng cơ chế và điều kiện áp dụng, giữ cảnh báo không dựa vào tối ưu này; ghi rõ biased locking tắt mặc định ở JDK 15 (JEP 374) và bị gỡ ở JDK 18 |
| core-037 | không lỗi | không sửa |
| core-038 | Ví dụ đời thực lẫn hai failure mode: deadlock class-init nhưng lại nói log chỉ còn NoClassDefFoundError với cause gốc ExceptionInInitializerError do timeout DB, trong khi deadlock không sinh hai lỗi đó | Gỡ câu lẫn lộn khỏi ví dụ đời thực và phần trả lời mẫu; giữ đúng cơ chế NoClassDefFoundError ở mục Bẫy thường gặp |
| core-039 | Gợi ý BreakIterator cho grapheme mà không nêu giới hạn phiên bản: JDK 17 trở xuống tách gần theo code point nên sai với emoji ghép ZWJ/cờ/skin-tone (đúng extended grapheme cluster từ JDK 20) | Bổ sung caveat JDK 20+ ở bảng chọn cách đếm và mục lỗi hay gặp, gợi ý ICU4J cho JDK cũ |
| core-040 | không lỗi | không sửa |

Đã chạy: qtool show từng câu, `node --check js/data/q-java.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` (OK), `node scripts/qtool.js check` cho cả 10 id (OK), `node scripts/check-owned.js tasks/T3649-audit-q-core-1.md`. Số object trước/sau không đổi; chỉ sửa nội dung các id có lỗi ở bảng trên bằng qtool `apply` với `@@ fix`.
Reviewed-by: kilo (T3649R)
