# T3790 — Rà soát chất lượng 10 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Audit-ids: design-041 design-042 design-049 design-050 design-051 design-052 design-043 design-044 design-045 design-046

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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3790-audit-q-design-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| design-041 | Trả lời mẫu 106 từ (<150) | Bổ sung câu thực chất về policy thuần/test độc lập, đạt 184 từ |
| design-042 | Trả lời mẫu 100 từ (<150) | Bổ sung câu thực chất về giữ chữ ký public/test bất biến khi gom luật, đạt 211 từ |
| design-049 | Ba câu follow thiếu dấu tiếng Việt; câu kênh push/SMS thiếu chữ "không" | Viết lại đủ dấu và thêm "không" đúng nghĩa |
| design-050 | Câu hỏi và follow thiếu dấu tiếng Việt; trả lời mẫu 141 từ | Thêm dấu; bổ sung trả lời mẫu đạt 204 từ |
| design-051 | Câu hỏi/follow thiếu dấu, typo "huyRelease"/"tran cong"; bước 5 dễ hiểu trừ kho hai lần; releaseExpired chưa chặn booking đã thanh toán | Sửa dấu/typo; làm rõ available đã trừ khi giữ chỗ, không trừ lần hai; đổi markReleased thành markReleasedIfHold |
| design-052 | Câu hỏi/follow thiếu dấu, typo "chamm"; cụm "tỉ lệ đọc/ghi cao" mơ hồ; trả lời mẫu 130 từ | Sửa dấu/typo/cụm thành "chênh lệch lớn"; bổ sung trả lời mẫu đạt 192 từ |
| design-043 | không lỗi | không sửa |
| design-044 | Thiếu điều kiện extension btree_gist cho exclusion constraint; trả lời mẫu 149 từ | Bổ sung lưu ý btree_gist; bổ sung trả lời mẫu đạt 179 từ |
| design-045 | Trả lời mẫu 134 từ | Bổ sung câu thực chất về giới hạn lỗi lưu và cảnh báo job chậm, đạt 193 từ |
| design-046 | không lỗi | không sửa |
Reviewed-by: kilo (T3790R)
