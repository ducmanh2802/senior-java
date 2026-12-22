# T4275 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: free
Owns: `js/data/q-banking.js`
Audit-ids: banking-131 banking-132 banking-133 banking-134 banking-135 banking-136 banking-137 banking-138 banking-139 banking-140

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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4275-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-131 | không lỗi | giữ nguyên |
| banking-132 | Bảng SLA có dòng `customer_notified` ngược: warning `> 99.5%`, critical `> 99.9%` (critical tốt hơn warning) | đổi thành `< 99.9%` (warning) và `< 99.5%` (critical), khớp logic các dòng khác |
| banking-133 | không lỗi | giữ nguyên |
| banking-134 | không lỗi | giữ nguyên |
| banking-135 | không lỗi | giữ nguyên |
| banking-136 | Ví dụ race condition mâu thuẫn: hai yêu cầu 60tr đều bị từ chối nhưng rồi lại nói A chốt used=110, B chốt used=170 | thay bằng ví dụ 2 yêu cầu 30tr, cả hai đọc used=50 và đi tiếp, A chốt 80, B chốt 110 (vượt 10tr), kèm bước B kiểm tra lại sẽ từ chối |
| banking-137 | không lỗi | giữ nguyên |
| banking-138 | không lỗi | giữ nguyên |
| banking-139 | `### Trả lời mẫu khi phỏng vấn` chỉ 94 từ (dưới 100) | viết lại thành 218 từ, giữ nguyên nội dung cũ và bổ sung ý version hóa cut-off/in-flight |
| banking-140 | `### Trả lời mẫu khi phỏng vấn` chỉ 92 từ (dưới 100) | viết lại thành 218 từ, giữ nguyên nội dung cũ và bổ sung chi tiết middleware/timeout/đối soát |

Kết quả: `node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js` đã ghi `js/data/index-light.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4275-audit-q-banking-1.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T4275R)
