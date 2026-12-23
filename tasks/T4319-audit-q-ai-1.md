# T4319 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Audit-ids: ai-171 ai-172 ai-173 ai-174 ai-175 ai-176 ai-177 ai-178 ai-179 ai-180

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-ai.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4319-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| ai-171 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~147) | Bổ sung nội dung về lưu kết quả từng case, eval trong CI, ghim phiên bản prompt/model/golden set để đạt 150–220 từ |
| ai-172 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~130) | Bổ sung về injection giấu trong layer ẩn PDF và phòng tuyến cuối của dual-model để đạt 150–220 từ |
| ai-173 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~148) | Bổ sung về chia quota công bằng và đọc token thực tế từ response usage để đạt 150–220 từ |
| ai-174 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~90) | Bổ sung về hybrid khắc phục miss từ khoá chính xác, đánh giá embedding trên domain, chunk quá dài bị cắt ngầm để đạt 150–220 từ |
| ai-175 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~80) | Bổ sung về overlap, bảng biểu phí lặp header, semantic chunking, đo recall@k trước khi chọn chiến lược để đạt 150–220 từ |
| ai-176 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~95) | Bổ sung về đọc actual usage từ response.usage(), retry 1-2 lần tôn trọng Retry-After, prompt caching prefix giống hệt từng byte, dashboard chi phí để đạt 150–220 từ |
| ai-177 | `### Trả lời mẫu khi phỏng vấn` dưới 150 từ (~80) | Bổ sung về không retry lỗi 4xx, giới hạn retry 2-3 lần, streaming idle timeout, fallback đã qua eval để đạt 150–220 từ |
| ai-178 | không lỗi | — |
| ai-179 | không lỗi | — |
| ai-180 | Sai chữ "atribu" trong heading `### Đo và atribu chi phí theo team` | Sửa thành `### Đo và ghi nhận chi phí theo team` |
