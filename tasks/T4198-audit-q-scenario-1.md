# T4198 — Rà soát chất lượng 10 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-141 scenario-142 scenario-143 scenario-144 scenario-145 scenario-146 scenario-147 scenario-148 scenario-149 scenario-150

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-scenario.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4198-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|----|-----|--------|
| scenario-141 | không lỗi | - |
| scenario-142 | Trả lời mẫu khi phỏng vấn 148 từ (<150) | Đã bổ sung nội dung về theo dõi replication lag lên 163 từ |
| scenario-143 | Trả lời mẫu khi phỏng vấn 109 từ (<150) | Đã bổ sung nội dung về bật virtual threads dần dần lên 152 từ |
| scenario-144 | Trả lời mẫu khi phỏng vấn 111 từ (<150) | Đã bổ sung nội dung về giới hạn đầu vào API gateway và cảnh báo CPU lên 151 từ |
| scenario-145 | Trả lời mẫu khi phỏng vấn 118 từ (<150) | Đã bổ sung nội dung về giới hạn bộ nhớ container lên 163 từ |
| scenario-146 | Trả lời mẫu khi phỏng vấn 105 từ (<150) | Đã bổ sung nội dung về cảnh báo batch và chạy thử trên dữ liệu gần production lên 151 từ |
| scenario-147 | Trả lời mẫu khi phỏng vấn 116 từ (<150) | Đã bổ sung nội dung về lưu múi giờ khách hàng và dùng DATE cho ngày sinh/hợp đồng lên 171 từ |
| scenario-148 | Trả lời mẫu khi phỏng vấn 102 từ (<150) | Đã bổ sung nội dung về load balancer idle timeout và kiểm tra rollback lên 151 từ |
| scenario-149 | không lỗi | - |
| scenario-150 | không lỗi | - |
Reviewed-by: kilo (T4198R)
