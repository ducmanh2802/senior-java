# T3866 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề jvm)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: jvm-064 jvm-065 jvm-066 jvm-067 jvm-068 jvm-069 jvm-070 jvm-071 jvm-072 jvm-073

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3866-audit-q-jvm-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jvm-064 | không lỗi | — |
| jvm-065 | không lỗi | — |
| jvm-066 | `### Trả lời mẫu khi phỏng vấn` 145 từ (<150) | bổ sung câu so sánh memory.current/memory.max + alert working set >80% limit → 170 từ |
| jvm-067 | không lỗi | — |
| jvm-068 | không lỗi (150 từ) | — |
| jvm-069 | không lỗi | — |
| jvm-070 | `### Trả lời mẫu khi phỏng vấn` 104 từ (<150) | bổ sung quy tắc remove() trong finally, RequestContextHolder tự xóa, dấu hiệu "kẻ giết người thầm lặng" → 179 từ |
| jvm-071 | `### Trả lời mẫu khi phỏng vấn` 72 từ (<150) | bổ sung orTimeout/completeOnTimeout, shutdown gracefully + awaitTermination, tên thread + metric, virtual thread vẫn cần semaphore → 183 từ |
| jvm-072 | `### Trả lời mẫu khi phỏng vấn` 75 từ (<150) | bổ sung stack trace rõ hơn, hạn chế deadline của preview, thay thế ổn định bằng virtual thread + allOf + orTimeout → 165 từ |
| jvm-073 | `### Trả lời mẫu khi phỏng vấn` 92 từ (<150) | bổ sung phương pháp benchmark A/B, HDR Histogram corrected latency, chạy 30–60 phút, quy tắc giữ G1 nếu đạt SLO → 177 từ |
Reviewed-by: kilo (T3866R)
