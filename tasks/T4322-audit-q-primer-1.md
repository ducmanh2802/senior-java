# T4322 — Rà soát chất lượng 10 câu hỏi trong q-primer.js (chủ đề primer)

Status: DONE
Agent: (free)
Owns: `js/data/q-primer.js`
Audit-ids: primer-003 primer-004 primer-011 primer-012 primer-013 primer-014 primer-015 primer-016 primer-017 primer-018

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-primer.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-primer.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4322-audit-q-primer-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

File đã có nội dung từ lần chạy trước (câu trả lời đã được mở rộng, các cặp Senior tip trùng đã được gộp, mục rác ở primer-018 đã bị lược). Tôi giữ phần tốt, sửa các lỗi còn lại và kiểm lại đủ 10 id.

| id | lỗi | đã sửa |
|---|---|---|
| primer-003 | Không lỗi: cơ chế Kafka (partition/offset/consumer group/at-least-once/outbox), đủ mục, 167 từ, không rác | Không sửa |
| primer-004 | Không lỗi: cache-aside/TTL/stampede/single-threaded đúng, 152 từ | Không sửa |
| primer-011 | Lẫn Hangul "분을" trong Trả lời mẫu ("build tăng분을 nhanh hơn") | Sửa thành "build nhanh hơn" (câu ~177 từ) |
| primer-012 | Không lỗi: flow diagram hợp lệ, cấu hình Nginx đúng, 156 từ | Không sửa |
| primer-013 | Ví dụ đời thực + Senior tip thụt 2 khoảng trắng (mất blockquote/paragraph đúng); `prefetch=100` ghi "(mặc định)" sai (Spring AMQP mặc định prefetch=1) | Bỏ thụt đầu dòng; sửa thành "(cấu hình của team)"; đã gộp 2 Senior tip trùng |
| primer-014 | Ví dụ thụt 2 khoảng trắng; giải thích `SameSite=Lax` sai (Lax vẫn gửi cookie ở top-level GET) | Bỏ thụt; sửa thành cookie đặt domain cũ hoặc `SameSite=Strict`, `Lax` vẫn gửi; đã gộp 2 Senior tip trùng |
| primer-015 | "Mong load balancing tự nhiên" là từ rác; Ví dụ thụt 2 khoảng trắng | Đổi thành "Vấn đề load balancing tự nhiên"; bỏ thụt; đã gộp 2 Senior tip trùng |
| primer-016 | Ví dụ thụt 2 khoảng trắng | Bỏ thụt; đã gộp 2 Senior tip trùng |
| primer-017 | Ví dụ thụt 2 khoảng trắng | Bỏ thụt; đã gộp 2 Senior tip trùng |
| primer-018 | Không lỗi còn lại (mục "### Trả lời phỏng vấn thế nào" rác đã bị lược ở lần trước) | Không sửa thêm |

Kiểm tra: `node --check js/data/q-primer.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4322-audit-q-primer-1.md` → `check-owned: OK`. 10 id: đủ 4 phần bắt buộc, Trả lời mẫu 152–183 từ, không heading trùng, không CJK/Hangul, không dòng thụt sai, không ~~~seq thiếu actor (câu không có seq; primer-012 có 1 flow hợp lệ).
Reviewed-by: kilo (T4322R)
