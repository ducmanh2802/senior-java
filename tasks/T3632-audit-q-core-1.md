# T3632 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-011 core-012 core-013 core-014 core-015 core-016 core-017 core-018 core-019 core-020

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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3632-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-011 | Không phát hiện lỗi kỹ thuật hay thiếu mục (đủ **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow; cơ chế clone native/copy constructor đúng) | Không sửa |
| core-012 | Ví dụ "dùng double trung gian ({{bd.add(BigDecimal.valueOf(0.1))}})… sai số vẫn lạ" tự mâu thuẫn (valueOf từ 0.1 là an toàn) và có lỗi chữ "lạ"; tên chuẩn "IEEE 754R" không chính xác | Đổi ví dụ sang tính {{0.1 + 0.2}} bằng double rồi mới convert; sửa "IEEE 754R" thành quy ước IEEE 754 |
| core-013 | Câu lưu DB lẫn lộn MySQL: "{{DATETIME}} (MySQL 8.0+ với {{TIMESTAMP}} tự convert)" sai (DATETIME không giữ timezone); bảng khuyên dùng LocalDateTime cho sinh nhật; bullet so sánh ZonedDateTime nói phải toInstant gây hiểu lầm về compareTo/equals | Sửa thành cột {{TIMESTAMP}} của MySQL (lưu UTC, hiển thị theo session tz) và nêu rõ DATETIME không tự convert; bỏ "sinh nhật" khỏi hàng LocalDateTime; viết lại bullet: compareTo so theo instant trước, equals xét cả zone nên muốn khẳng định cùng thời điểm thì so qua Instant |
| core-014 | Bullet "{{Comparator.naturalOrder()}} an toàn cho wrapper null (ném NPE)" mâu thuẫn; Senior tip gán nhãn diagnostic cho cả {{PrintCompilation}} (chỉ {{PrintInlining}} mới cần UnlockDiagnosticVMOptions) | Đổi thành "không an toàn với null (ném NPE)… bọc nullsFirst/nullsLast"; tách riêng PrintInlining là flag diagnostic cần kèm -XX:+UnlockDiagnosticVMOptions |
| core-015 | Bullet "resource trước vẫn được đóng (Java 9+ hỗ trợ resource final…)" gán nhầm cơ chế đóng cho tính năng Java 9; khuyên dùng {{volatile}} cho mẫu check-then-set không đủ atomic | Tách hai ý: resource đã khởi tạo trước vẫn đóng khi resource sau lỗi; Java 9 chỉ thêm việc dùng biến final/effectively-final làm resource. Đổi khuyến nghị thread-safety sang {{synchronized}} quanh check-then-set, nêu volatile đơn độc không đủ |
| core-016 | Pitfall "{{EnumSet}} không serializable tốt qua một số framework cũ" không đúng/chưa có cơ sở (EnumSet và EnumMap đều implements Serializable) | Thay bằng pitfall đúng: EnumSet/EnumMap đều không thread-safe, chia sẻ đa thread cần đồng bộ hoá/cấu trúc concurrent |
| core-017 | Tóm tắt gộp "Java 8+ cho phép default/static/private method" (private method là Java 9); bullet nói default method dùng được "method public/protected" của class implement là không chính xác | Sửa Tóm tắt: Java 8 default/static, Java 9 thêm private; sửa bullet: default method chỉ dựa vào các method public mà interface khai báo vì không biết class cụ thể sau {{this}} |
| core-018 | Khái quát NIO là non-blocking (FileChannel vẫn blocking); snippet ByteBuffer put→flip→channel.read→compact sai thứ tự chế độ đọc/ghi; "{{Files.lines}}… tự đóng stream khi xong" gây hiểu lầm; gán "{{transferTo}} trả về…" cho Java 9+ và khẳng định tuyệt đối sendfile trên Linux cho file↔file | Giới hạn non-blocking cho socket qua Selector (FileChannel vẫn blocking) ở Tóm tắt và bảng; viết lại snippet read→flip→get→compact; sửa Files.lines thành "phải đóng bằng try-with-resources"; bỏ nhãn Java 9+, nêu transferTo không đảm bảo hết một lần và chỉ copy trực tiếp "khi được hỗ trợ" (sendfile với socket/copy_file_range) |
| core-019 | Số benchmark bịa/không hợp lý (~1-2 ns/op cho +/StringBuilder, ~50-100 ns/op và "chậm 50-100 lần" cho String.format — đo thử JDK 17 cho cỡ hàng chục/trăm ns); flag {{-XX:+PrintStringConcat}} không tồn tại (JDK 17 báo Unrecognized VM option) | Bỏ con số ns/op cố định, chỉ giữ kết luận định tính + khuyên đo bằng JMH; thay mọi nhắc {{-XX:+PrintStringConcat}} bằng việc xem bytecode bằng {{javap -c}} (invokedynamic/StringConcatFactory) |
| core-020 | Từ nước ngoài lạc "couverture test" (tiếng Pháp); câu kết Trả lời mẫu cụt "…kế thừa theo chi." | Đổi thành "test không bao phủ"; hoàn thiện câu kết thành "…dùng composition thay vì kế thừa chỉ để dùng lại code." |

Nghiệm thu đã chạy: `node --check js/data/q-java.js` OK; `node scripts/build-light-index.js` đã ghi index-light; `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo related-index/search-index cũ là có sẵn từ trước, ngoài phạm vi task này).
Reviewed-by: kilo (T3632R)
