# T3994 — Rà soát chất lượng 10 câu hỏi trong q-kotlin.js (chủ đề kotlin)

Status: DONE
Agent: (free)
Owns: `js/data/q-kotlin.js`
Audit-ids: kotlin-041 kotlin-042 kotlin-043 kotlin-044 kotlin-045 kotlin-046 kotlin-047 kotlin-048 kotlin-049 kotlin-050

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-kotlin.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3994-audit-q-kotlin-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| kotlin-041 | "Trả lời mẫu" chỉ ~97 từ (<100), thiếu phần 150–220 từ | Đã mở rộng thêm thông tin về Persistable/isNew, copy(), test HashSet sau persist/flush |
| kotlin-042 | "Trả lời mẫu" chỉ ~90 từ (<100) | Đã mở rộng thêm stack trace, JSpecify @NullMarked, test contract, log context |
| kotlin-043 | "Trả lời mẫu" chỉ ~85 từ (<100) | Đã mở rộng thêm chi phí rewrite, Dispatchers.IO, ThreadLocal, đo p99/throughput/pool |
| kotlin-044 | "Trả lời mẫu" chỉ ~92 từ (<100) | Đã mở rộng thêm Set/Map, constructor no-arg private, factory method, copy()/dirty checking, test HashSet |
| kotlin-045 | "Trả lời mẫu" ~109 từ (100–150) | Đã mở rộng thêm T!, custom @Query không có convention, endpoint 500 giảm về 0 |
| kotlin-046 | "Trả lời mẫu" ~115 từ (100–150) | Đã mở rộng thêm JFR event, carrier thread alert, virtual time, Semaphore(10), p99 220ms |
| kotlin-047 | "Trả lời mẫu" ~132 từ (100–150) | Đã mở rộng thêm TABLE_PER_CLASS, kotlin-jpa không sinh cho embeddable id, lost update, OptimisticLockException |
| kotlin-048 | "Trả lời mẫu" ~106 từ (100–150) | Đã mở rộng thêm stack trace chỉ Kotlin, integration test với SDK thật |
| kotlin-049 | "Trả lời mẫu" chỉ ~89 từ (<100) | Đã mở rộng thêm baseline metrics, cancellation propagation, pinning risk, HikariCP |
| kotlin-050 | "Trả lời mẫu" chỉ ~88 từ (<100) | Đã mở rộng thêm final class, @Entity/@Embeddable/@MappedSuperclass, test HashSet sau persist/flush |

Lưu ý: `node scripts/validate.js` không in OK do lỗi trước đó ở `js/data/q-remote.js` (dòng 5385: `id: '},`, hỏng cú pháp, không phải file sở hữu task này, không liên quan kotlin). `check-owned: OK` cho `js/data/q-kotlin.js`; không có lỗi validate liên quan kotlin.
Reviewed-by: kilo (T3994R)
