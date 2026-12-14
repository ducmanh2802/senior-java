# T3663 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-001 design-002 design-003 design-004 design-005 design-006 design-007 design-008 design-009 design-010

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-system-design.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3663-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-001 | Câu mở đầu ví dụ đời thực sai chủ ngữ: "ứng dụng ... từng bị interviewer hỏi" rồi đổi chủ ngữ sang ứng viên | Viết lại câu mở đầu: ứng viên được hỏi thiết kế cho ứng dụng fintech quy mô vừa |
| design-002 | Luồng đọc chỉ tra replica rồi cache "null" 404: link vừa tạo có thể bị replication lag che và bị cache 404 30–60 giây | Replica miss thì đọc primary một lần trước khi kết luận; chỉ cache null khi cả replica lẫn primary đều không có |
| design-003 | Lua script dùng `now_ms` từ đồng hồ app (ARGV), mâu thuẫn với lưu ý ngay dưới khuyến cáo dùng giờ Redis để tránh lệch giờ giữa các node | Script lấy `now` bằng `redis.call('TIME')`, bỏ tham số now_ms, đánh số lại ARGV (cost là ARGV[3]) |
| design-004 | Triệu chứng mâu thuẫn nguyên nhân gốc: khách "đặt hàng thành công" nhưng hệ thống báo hết hàng, trong khi nguyên nhân là script từ chối toàn bộ do thiếu warmup | Triệu chứng đổi thành khách đồng loạt thấy "hết hàng" dù còn kho, khớp với nguyên nhân gốc |
| design-005 | Nguyên nhân gốc của ví dụ sai cơ chế: nói unique index trên (txn_id, account_id, direction) mà retry vẫn ghi bút toán hai — nếu cùng txn_id thì unique đã chặn | Sửa nguyên nhân gốc: handler không tra idempotency record theo Idempotency-Key, mỗi retry là txn_id mới nên unique index không chặn được |
| design-006 | Sơ đồ kiến trúc ASCII vỡ dòng/ký tự rác (`Service A --Service B`, đường ống lệch); phân loại lỗi retry ghi mọi 4xx là vĩnh viễn, mâu thuẫn với 429 ở câu trước | Thay sơ đồ bằng khối ~~~flow hợp lệ; sửa thành "đa số 4xx trừ 408 và 429" là lỗi vĩnh viễn |
| design-007 | Đoạn "Trả lời mẫu khi phỏng vấn" dài 234 từ, vượt khoảng 150–220 từ | Rút gọn còn 185 từ, giữ nguyên ý chính (hybrid, ngưỡng celebrity động, feature flag) |
| design-008 | Ví dụ đời thực mâu thuẫn timeline: nói key hết TTL 60 giây trước khi reconnect nhưng reconnect xảy ra trong 2 giây; cụm "hội thoại nhóm 1-1" vô nghĩa | Triệu chứng đổi thành "hội thoại 1-1"; nguyên nhân null do session nằm trên gateway cũ đã restart, gateway mới chưa có thông tin |
| design-009 | Code single-flight xoá lock vô điều kiện (`redis.delete`) — có thể xoá lock của request khác sau khi TTL hết hạn; ví dụ dùng lệnh `KEYS product:*` trên production (quét toàn bộ keyspace, chặn Redis) | Lock dùng token UUID và chỉ xoá khi token khớp; lệnh điều tra đổi sang `redis-cli --scan --pattern` kèm lưu ý tránh KEYS |
| design-010 | Đoạn "Trả lời mẫu khi phỏng vấn" dài 251 từ, vượt khoảng 150–220 từ | Rút gọn còn 215 từ, giữ nguyên các ý: tránh lock, Lua kiểm tra token, GC pause, fencing token, etcd/ZooKeeper, giới hạn của Redlock |

Đã chạy `node --check js/data/q-system-design.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK (cảnh báo còn lại thuộc file khác, có từ trước), và kiểm tra lại cả 10 câu: đủ Tóm tắt/Ví dụ đời thực/Trả lời mẫu/Senior tip/follow, không heading trùng, không chữ CJK, không backtick hay `${`, các khối ~~~ đóng mở đủ, mẫu phỏng vấn đều 150–220 từ; số object không đổi.
Reviewed-by: kilo (T3663R)
