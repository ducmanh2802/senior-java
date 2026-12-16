# T3877 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề jvm)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: jvm-074 jvm-075 jvm-079 jvm-080 jvm-081 jvm-082 jvm-083 jvm-084 jvm-085 jvm-086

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3877-audit-q-jvm-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jvm-074 | Phần "Trả lời mẫu khi phỏng vấn" chỉ 74 từ (<100) | Viết lại 171 từ, giọng Senior, đủ nội dung |
| jvm-075 | Phần "Trả lời mẫu khi phỏng vấn" chỉ 82 từ (<100) | Viết lại 159 từ, quy trình JFR + tối ưu allocation |
| jvm-079 | Phần "Trả lời mẫu khi phỏng vấn" chỉ 71 từ (<100) | Viết lại 155 từ, Gen ZGC vs G1, số liệu before/after |
| jvm-080 | Phần "Trả lời mẫu khi phỏng vấn" chỉ 51 từ (<100) | Viết lại 158 từ, MaxRAMPercentage + công thức sizing RSS |
| jvm-081 | Phần "Trả lời mẫu khi phỏng vấn" chỉ 53 từ (<100) | Viết lại 155 từ, JFR Top Allocators + sửa allocation |
| jvm-082 | không lỗi | Giữ nguyên (169 từ, đủ các phần) |
| jvm-083 | không lỗi | Giữ nguyên (167 từ, đủ các phần) |
| jvm-084 | không lỗi | Giữ nguyên (169 từ, đủ các phần) |
| jvm-085 | Đoạn văn trùng lặp ("Một lệnh khớp có thể tạo hàng chục object…" lặp 2 lần) và typo "chỉHeap" | Xoá đoạn trùng, sửa "chỉHeap" → "chỉ Heap" (trả lời mẫu 152 từ OK) |
| jvm-086 | Phần "Trả lời mẫu khi phỏng vấn" chỉ 88 từ (<100) | Viết lại 157 từ, chọn GC cho p99 < 5 ms, benchmark + trade-off |
Reviewed-by: kilo (T3877R)
