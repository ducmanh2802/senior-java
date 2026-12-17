# T3908 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-097 design-098 design-099 design-100 design-101 design-102 design-103 design-104 design-105 design-106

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3908-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-097 | `### Trả lời mẫu khi phỏng vấn` chỉ 64 từ, dưới 150 | Đã mở rộng lên ~176 từ, giữ nguyên nội dung gốc, thêm chi tiết workload, EC/replication, metadata cache, multipart, versioning, GC, scale |
| design-098 | `### Trả lời mẫu khi phỏng vấn` chỉ 56 từ, dưới 150 | Đã mở rộng lên ~182 từ, giữ nguyên nội dung gốc, thêm pull/push lựa chọn, TSDB nén/downsampling/retention, cardinality limit, Alertmanager chi tiết |
| design-099 | `### Trả lời mẫu khi phỏng vấn` chỉ 122 từ, dưới 150 | Đã mở rộng lên ~202 từ, giữ nguyên nội dung gốc, thêm expires_at, worker expiry, appointment gốc an toàn, optimistic lock fallback |
| design-100 | `### Trả lời mẫu khi phỏng vấn` chỉ 109 từ, dưới 150 | Đã mở rộng lên ~188 từ, giữ nguyên nội dung gốc, thêm chunk cân bằng, dependency row, crash giữa chunk, PARTIAL_SUCCESS |
| design-101 | `### Trả lời mẫu khi phỏng vấn` chỉ 106 từ, dưới 150 | Đã mở rộng lên ~187 từ, giữ nguyên nội dung gốc, thêm server time, HSM worker tách, circuit breaker, 4xx không retry, correlation_id |
| design-102 | `### Trả lời mẫu khi phỏng vấn` chỉ 149 từ, dưới 150 | Đã mở rộng lên ~196 từ, giữ nguyên nội dung gốc, thêm SSE/WebSocket, protobuf payload |
| design-103 | không lỗi (153 từ, trong khoảng 150–220) | — |
| design-104 | không lỗi (159 từ, trong khoảng 150–220) | — |
| design-105 | không lỗi (160 từ, trong khoảng 150–220) | — |
| design-106 | không lỗi (171 từ, trong khoảng 150–220) | — |

Đã chạy `node --check`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, và `node scripts/check-owned.js` → OK.
Reviewed-by: kilo (T3908R)
