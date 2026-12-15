# T3776 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-041 microservices-042 microservices-043 microservices-044 microservices-045 microservices-046 microservices-047 microservices-048 microservices-049 microservices-050

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-microservices.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3776-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-041 | không lỗi | Không sửa. Idempotency-Key/claim/TTL nhất quán; Trả lời mẫu 167 từ |
| microservices-042 | Placeholder hỏng, thiếu tên property: `{{framework}}` | `{{framework}}` → `{{server.forward-headers-strategy=framework}}` |
| microservices-043 | không lỗi | Không sửa. Luồng mark-for-delete/orphan và bảng 200/207/202/409 nhất quán |
| microservices-044 | Tóm tắt gọi mảng chi tiết là `detail[]`, nhưng field `detail` của ProblemDetail là chuỗi | `{{detail[]}}` → `{{items[]}}` ở Tóm tắt, khớp ví dụ envelope dùng `items` |
| microservices-045 | không lỗi | Không sửa. Lua token bucket, bảng tier và ví dụ nhất quán |
| microservices-046 | Ví dụ đời thực lệch phiên bản: migration đang sửa là 2.15 nhưng bước kiểm tra ghi 2.16 | `đều là 2.16` → `đều là 2.15` |
| microservices-047 | Định nghĩa HW lệch ví dụ HW=4; câu batch khẳng định tuyệt đối không giải nén; bảng RF=3/minISR=1 mất 2 broker ghi vô điều kiện; sai tên metric; Trả lời mẫu thiếu từ | HW sửa thành ranh giới bằng min LEO; batch thêm điều kiện mặc định/cấu hình lệch; ghi tiếp chỉ khi replica còn lại đủ điều kiện làm leader; `UnderMinIsrPartitions` → `UnderMinIsrPartitionCount`; Trả lời mẫu 131 → 163 từ |
| microservices-048 | Sticky partitioner ghi từ Kafka 3.3 trong thân bài, mâu thuẫn với 2.4 ở Trả lời mẫu | `từ Kafka 3.3` → `từ Kafka 2.4` (KIP-480) |
| microservices-049 | Trạng thái KIP-932 lỗi thời: chưa ghi GA, thiếu RENEW và DLQ mới; Trả lời mẫu 224 từ vượt trần 220 | Ghi production-ready từ Kafka 4.2, thêm RENEW từ 4.2, DLQ tuỳ chọn từ Kafka 4.4 với KIP-1191 và `share.version=2`; cắt phụ Trả lời mẫu 224 → 210 từ |
| microservices-050 | HW/LEO lệch một offset giữa định nghĩa, sơ đồ text và seq; điều kiện ack `HW >=` sai hệ quy chiếu; leader chết bị ghi thành `NotEnoughReplicas` | HW = min LEO và consumer đọc offset nhỏ hơn HW; sửa sơ đồ LEO/HW cho khớp; ack khi HW vượt offset cuối; partition ngừng ghi vì chưa có leader đủ điều kiện |

Kiểm chứng phạm vi file sở hữu: `node --check js/data/q-microservices.js` OK; `node scripts/qtool.js check js/data/q-microservices.js` OK (các lỗi còn lại thuộc file khác trong worktree chung); `node scripts/check-owned.js tasks/T3776-audit-q-microservices-1.md` → `check-owned: OK`. Số object không đổi; Trả lời mẫu của cả 10 câu đều trong khoảng 163–210 từ. `node scripts/build-light-index.js` đã chạy và ghi `js/data/index-light.js` thành công. `node scripts/validate.js` toàn cục không báo lỗi nào thuộc `q-microservices.js`, nhưng vẫn exit 1 vì 3 lỗi ở `quiz-java.js` (file của task khác trong worktree chung) và cảnh báo index cũ do các agent khác tiếp tục sửa dữ liệu — integrator chạy lại `build-light-index.js` + `validate.js` ở bước tích hợp.
Reviewed-by: kilo (T3776R)
