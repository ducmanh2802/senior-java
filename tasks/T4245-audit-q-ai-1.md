# T4245 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Audit-ids: ai-021 ai-022 ai-023 ai-024 ai-025 ai-026 ai-027 ai-028 ai-029 ai-030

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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4245-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| ai-021 | Trả lời mẫu khi phỏng vấn ~88 từ (thiếu 150-220) | Mở rộng thành ~180 từ, thêm chi tiết về Spring AI retry config và bulkhead |
| ai-022 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150-220) | Mở rộng thành ~180 từ, thêm chi tiết về Spring AI version diff và LangChain4j singleton |
| ai-023 | Trả lời mẫu khi phỏng vấn ~85 từ (thiếu 150-220) | Mở rộng thành ~180 từ, thêm chi tiết về cột embed_model/content_hash và CREATE INDEX CONCURRENTLY |
| ai-024 | Trả lời mẫu khi phỏng vấn ~90 từ (thiếu 150-220) | Mở rộng thành ~180 từ, thêm cảnh báo mock deep stub và snapshot test |
| ai-025 | Trả lời mẫu khi phỏng vấn ~95 từ (thiếu 150-220), thiếu refs | Mở rộng thành ~180 từ, thêm chi tiết tokenizer/output token; thêm refs Spring AI testing + Eugene Yan |
| ai-026 | Không lỗi | Không sửa |
| ai-027 | Không lỗi | Không sửa |
| ai-028 | Không lỗi | Không sửa |
| ai-029 | Không lỗi | Không sửa |
| ai-030 | Trả lời mẫu khi phỏng vấn ~145 từ (gần ngưỡng 150) | Mở rộng thành ~165 từ, thêm yêu cầu handoff kèm tóm tắt hội thoại |
Reviewed-by: kilo (T4245R)
