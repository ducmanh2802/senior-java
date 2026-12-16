# T3840 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-091 microservices-092 microservices-093 microservices-094 microservices-095 microservices-096 microservices-097 microservices-098 microservices-099 microservices-100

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3840-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-091 | không lỗi | không cần sửa |
| microservices-092 | Trả lời mẫu khi phỏng vấn ~134 từ (<150) | mở rộng thêm chi tiết thực tế (Maven plugin, CI, TopicRecordNameStrategy) lên ~165 từ |
| microservices-093 | Trả lời mẫu khi phỏng vấn ~133 từ (<150) | thêm monitoring dedup_rate, processed_messages_size lên ~155 từ |
| microservices-094 | Trả lời mẫu khi phỏng ví trị ~140 từ (<150) | thêm ví dụ kết hợp CDC+polling thực tế lên ~155 từ |
| microservices-095 | Trả lời mẫu khi phỏng ví trị ~133 từ (<150) | thêm thực tế dùng Temporal workflow, activity retry policy lên ~155 từ |
| microservices-096 | Trả lời mẫu khi phỏng ví trị ~115 từ (<150) | thêm Maven generate-sources, CI fail, TopicRecordNameStrategy multi-event lên ~155 từ |
| microservices-097 | Trả lời mẫu khi phỏng ví trị ~122 từ (<150) | thêm safety margin 10-20%, metric deadline_remaining_ms, alert p99 âm lên ~150 từ |
| microservices-098 | Trả lời mẫu khi phỏng ví trị ~123 từ (<150) | thêm Spring Cloud Gateway weight-based, Redis session, monolith song song 2 tháng lên ~155 từ |
| microservices-099 | Trả lời mẫu khi phỏng ví trị ~114 từ (<150) | thêm Debezium replicate 8 bảng, p99 90→20ms, cutover 6 tuần, xoá 14 FK, monitor lag <1s lên ~150 từ |
| microservices-100 | Trả lời mẫu khi phỏng ví trị ~110 từ (<150) | thêm reconciliation job 5 phút, CDC monolith→DB mới, outbox cutover, lệch về 0 lên ~150 từ |
Reviewed-by: kilo (T3840R)
