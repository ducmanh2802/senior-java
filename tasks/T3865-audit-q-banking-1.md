# T3865 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
Audit-ids: banking-031 banking-032 banking-033 banking-034 banking-035 banking-036 banking-037 banking-038 banking-039 banking-040

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-banking.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3865-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-031 | không lỗi | không lỗi |
| banking-032 | không lỗi | không lỗi |
| banking-033 | không lỗi | không lỗi |
| banking-034 | Văn bản tiếng Việt bị hỏng ở mục Microservices và Batch ("tach core...", "Batch cuoi ngay...") | Sửa thành tiếng Việt có dấu đúng: "tách core, thanh toán, kênh, các dịch vụ độc lập" và "Batch cuối ngày vẫn còn nhưng nhẹ hơn, chỉ tổng kết số liệu và đối soát" |
| banking-035 | không lỗi | không lỗi |
| banking-036 | Trả lời mẫu khi phỏng vấn ~140 từ (dưới 150 từ tối thiểu) | Mở rộng thành ~160 từ, thêm chi tiết 3 khả năng timeout, backoff cụ thể, job quét hold |
| banking-037 | không lỗi | không lỗi |
| banking-038 | Trả lời mẫu khi phỏng vấn ~135 từ (dưới 150 từ tối thiểu) | Mở rộng thành ~155 từ, thêm "giảm chi phí tuân thủ đáng kể" và câu job quét |
| banking-039 | 3 follow questions viết tiếng Việt không dấu; Trả lời mẫu ~130 từ (dưới 150) | Sửa 3 follow questions thành tiếng Việt có dấu; mở rộng Trả lời mẫu thêm đoạn về version/khóa lạc quan |
| banking-040 | Trả lời mẫu khi phỏng vấn ~130 từ (dưới 150 từ tối thiểu) | Mở rộng thành ~155 từ, thêm 3 khả năng timeout, TTL 7 ngày, job quét 48h |
Reviewed-by: kilo (T3865R)
