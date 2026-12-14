# T3699 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-021 microservices-022 microservices-023 microservices-024 microservices-025 microservices-026 microservices-027 microservices-028 microservices-029 microservices-030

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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3699-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-021 | Trả lời mẫu 109 từ (dưới chuẩn 150–220); typo "ten" thiếu dấu | Mở rộng trả lời mẫu lên 186 từ (thêm migration breaking change tạm NONE → consumer đọc cả hai dạng → bật lại check, reserved field number Protobuf, kiểm transitive); sửa "ten" → "tên" |
| microservices-022 | Trả lời mẫu 108 từ | Mở rộng trả lời mẫu lên 190 từ (relay polling/CDC phải idempotent, giữ processed_message quá cửa sổ redelivery trước khi dọn TTL, natural-key upsert chỉ khi insert theo khóa nghiệp vụ duy nhất chứ không cho cộng dồn/gọi API ngoài) |
| microservices-023 | Trả lời mẫu 103 từ; đoạn code đăng ký compensation SAU bước đã chạy — sai với khuyến nghị Temporal, sẽ mất bù khi bước tạo side-effect rồi lỗi/timeout giữa chừng | Đổi thứ tự: đăng ký compensation TRƯỚC bước ở cả mục "Compensation trong orchestration" và snippet Java, ghi rõ action bù phải idempotent/no-op khi bước chưa chạy; mở rộng trả lời mẫu lên 183 từ |
| microservices-024 | Trả lời mẫu 111 từ | Mở rộng trả lời mẫu lên 189 từ (load-test để sizing theo heap sau Full GC + bộ nhớ native, tách migration nặng thành Job, điều kiện QoS Guaranteed là request=limit cho cả CPU lẫn memory) |
| microservices-025 | Trả lời mẫu 134 từ | Mở rộng trả lời mẫu lên 176 từ (truyền thời gian còn lại thay timestamp tuyệt đối để tránh clock skew, gắn hạn xử lý expires-at cho message async) |
| microservices-026 | Trả lời mẫu 120 từ | Mở rộng trả lời mẫu lên 190 từ (thread-pool bulkhead không có cấu hình thời gian chờ riêng trong queue nên queueCapacity ngắn + timeout tổng ở client; semaphore giữ maxWaitDuration=0 để fail fast) |
| microservices-027 | Trả lời mẫu 125 từ | Mở rộng trả lời mẫu lên 169 từ (gộp/tách theo từng bước strangler, giữ adapter tạm, đo latency và số service phải deploy sau mỗi bước trước khi xóa đường cũ) |
| microservices-028 | Trả lời mẫu 138 từ | Mở rộng trả lời mẫu lên 192 từ (projection idempotent + kiểm version + replay từ checkpoint khi lệch dữ liệu, quyết định hiển thị độ cũ khi lag vượt ngưỡng) |
| microservices-029 | Trả lời mẫu 135 từ | Mở rộng trả lời mẫu lên 188 từ (chỉ commit offset liên tục đã hoàn thành khi xử lý song song theo key, non-blocking retry chỉ cho event không cần thứ tự nghiêm ngặt) |
| microservices-030 | Trả lời mẫu 132 từ; thiếu caveat KIP-848: khi bật `group.protocol=consumer`, `partition.assignment.strategy`/`session.timeout.ms` phía client không còn áp dụng (broker quản lý assignment + session timeout phía server) | Thêm caveat vào mục "Cách vận hành"; mở rộng trả lời mẫu lên 168 từ |

Kiểm tra chung cả 10 câu: đủ **Tóm tắt:**, `### Ví dụ đời thực`, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:` và `follow`; không trùng heading, không ký tự Trung/Nhật/Hàn, không `+- `, không backtick/`${` trong đáp án; mọi `~~~seq` (025, 026) khai báo đủ actor. Đã chạy `node --check js/data/q-microservices.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`
Reviewed-by: kilo (T3699R)
