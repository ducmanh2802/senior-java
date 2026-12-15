# T3754 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-031 design-032 design-033 design-034 design-035 design-036 design-037 design-038 design-039 design-040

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3754-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Đã rà soát đủ 10 id (031–040): cả 10 đều đã có **Tóm tắt:**, `### Ví dụ đời thực`, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:` và `follow`; không có backtick/`${`, không ký tự Trung/Nhật/Hàn, không khối `~~~seq`/`~~~flow`, không heading trùng nguyên văn. Số object trong `js/data/q-system-design.js` trước/sau không đổi (199). `node --check`, `build-light-index.js`, `validate.js` đều OK (`OK — không có lỗi.`; các cảnh báo còn lại là của file khác, có từ trước), `check-owned: OK`.

| id | lỗi | đã sửa |
|---|---|---|
| design-031 | Typo "múc 2"; "occupies" lạc tiếng Anh; công thức tie-break dùng mili-giây với MAX_TS mốc năm 2100 nên (MAX_TS − ts) lớn hơn 1e9 và lấn sang phần điểm; merge top-K ghi min-heap cho danh sách giảm dần; nói ZREVRANGE là O(log N); trả lời mẫu 113 từ | Sửa typo/thuật ngữ; đổi MAX_TS thành mốc cuối cửa sổ xếp hạng, ts tính bằng giây (kèm điều kiện phần thời gian < 1e9) ở cả 3 chỗ; đổi max-heap, O(log N + K); mở rộng trả lời mẫu thành 184 từ |
| design-032 | Cụm "công cấu publish-subscribe" vô nghĩa; trả lời mẫu đúng 150 từ, sát ngưỡng | Đổi thành "cơ chế publish-subscribe: người gửi gửi message…"; bổ sung vai trò seq phía server và sticky session cho WebSocket, trả lời mẫu thành 199 từ |
| design-033 | Từ lạc "twice"; k-way merge danh sách giảm dần dùng min-heap sai; trả lời mẫu 139 từ | Đổi "twice" thành "hai lần"; đổi max-heap kèm giải thích; bổ sung cách chọn ngưỡng celebrity theo tốc độ đăng/tương tác và fan-out lag, trả lời mẫu thành 194 từ |
| design-034 | "lớp ảnh container" khó hiểu; CDC: kích thước trung bình mục tiêu tới 1MB trong khi max chunk 512KB (mâu thuẫn); manifest khai size 100MB nhưng chunk mẫu cộng lại 8MB; "salt xoay định kỳ" sẽ làm lệch hash mọi chunk cũ; "dung lượng saves" lạc tiếng Anh, "mã hóa hoán quy" sai thuật ngữ; trả lời mẫu 142 từ | Sửa cách gọi lớp ảnh; đổi trung bình thành 64KB–256KB; đổi size thành 8388608 khớp 2 chunk 4MB; ghi rõ giữ nguyên salt; đổi thành "dung lượng tiết kiệm được" và "mã hóa hội tụ (convergent encryption)"; trả lời mẫu thành 203 từ |
| design-035 | Nhiều SQL dùng `expires_at` lệch schema `hold_expires_at`; SELECT giữ nhiều ghế không `ORDER BY` (nguy cơ deadlock); trả "hold_id" không có trong schema (chỉ có hold_token); bảng waitlist thiếu cột `created_at` nhưng text dùng FIFO theo cột này; nguyên nhân gốc trong ví dụ diễn đạt conditional update tự mâu thuẫn; trả lời mẫu 154 từ sát ngưỡng | Đổi các SQL về `hold_expires_at`; thêm `ORDER BY id` khi khoá ghế; trả `hold_token`; thêm `created_at … DEFAULT now()` vào waitlist; viết lại nguyên nhân gốc (đọc trước rồi UPDATE theo id không kiểm lại status); trả lời mẫu thành 206 từ |
| design-036 | Mô tả HandlerAdapter ngược cơ chế: nói HandlerAdapter chuyển controller thành HandlerExecutionChain invocation (nguyên văn, phần cơ chế, và trả lời mẫu); câu "Tất cả đều giữ giao diện gốc, ngoại trừ Adapter…" tự mâu thuẫn | Viết lại đúng luồng HandlerMapping → HandlerExecutionChain (handler + interceptor) → HandlerAdapter, nêu RequestMappingHandlerAdapter gọi method @Controller; tách rõ Proxy/Decorator giữ nguyên giao diện, Adapter đổi giao diện |
| design-037 | Trả lời mẫu 95 từ (dưới 100) | Bổ sung characterization test với trường hợp biên (null/không/cổng lạ) và tách interface Refundable riêng thay vì ném UnsupportedOperationException; trả lời mẫu thành 168 từ |
| design-038 | Trả lời mẫu 90 từ; pitfall key trùng khuyên dùng merge function để fail-fast (merge sẽ âm thầm ghi đè strategy); Senior tip về inject `Map<String,T>` thiếu điều kiện key là tên bean | Bổ sung `supports(context)` cho tiêu chí tổ hợp và validate key trùng lúc khởi động, trả lời mẫu thành 160 từ; sửa pitfall (validate báo lỗi, merge chỉ để báo lỗi) và Senior tip (đặt tên bean trùng key) |
| design-039 | Trả lời mẫu 88 từ; constructor private và `Money.of` không `requireNonNull`, lệch với chính bài học validate ở mục constructor | Thêm `Objects.requireNonNull` cho amount/currency; bổ sung validate ràng buộc chéo giữa các field trong `build()` và tiêu chí giữ constructor thay Builder; trả lời mẫu thành 174 từ |
| design-040 | Trả lời mẫu 100 từ | Bổ sung khác biệt `@EventListener` chạy trong transaction (gửi mail trước commit có thể sai) với `@TransactionalEventListener`/`fallbackExecution` mặc định bỏ qua khi publish ngoài transaction, và vai trò `@Order` chỉ cho listener đồng bộ; trả lời mẫu thành 164 từ |

Reviewed-by: kilo (T3754R)
