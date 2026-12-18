# T4047 — Rà soát chất lượng 3 câu hỏi trong q-frontend.js (chủ đề frontend)

Status: DONE
Agent: free
Owns: `js/data/q-frontend.js`
Audit-ids: frontend-050 frontend-051 frontend-052

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-frontend.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-frontend.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4047-audit-q-frontend-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| frontend-050 | Không lỗi. Đúng kỹ thuật (Pinia singleton, useOtherStore trong action, optimistic snapshot + rollback, Spring Boot 201/404/500, Principal, $reset). Markup hợp lệ, không CJK/`+- `/heading trùng. Trả lời mẫu 170 từ (trong 150–220). | Giữ nguyên. |
| frontend-051 | Trả lời mẫu khi phỏng vấn chỉ 104 từ (dưới 150). Các phần còn lại đúng (role=grid/aria-rowcount/aria-rowindex 1-based/tabIndex/aria-live, Spring Data Page/PageRequest/Sort). | Thêm nội dung thật: kiểm tra bàn phím + luồng đọc với NVDA/VoiceOver (axe không bắt được), cập nhật aria-live khi nạp dữ liệu và giữ nguyên vị trí focus. 104 → 179 từ. |
| frontend-052 | Trả lời mẫu khi phỏng vấn chỉ 130 từ (dưới 150). Các phần còn lại đúng (Pinia computed cross-step, Bean Validation @Valid/@AssertTrue, ProblemDetail RFC 9457, aria-invalid/aria-describedby). | Thêm nội dung thật: server là nguồn sự thật cuối, map lỗi nghiệp vụ về field để client hiển thị đúng ô. 130 → 168 từ. |

Lưu ý: `node scripts/build-light-index.js` / `node scripts/validate.js` đang tạm bị chặn bởi lỗi cú pháp trong `q-microservices.js` (đây là file của agent khác đang sửa dở, dòng 14583, sai template literal) nên file đó không load → path.js/projects.js báo thiếu microservices-XXX và index-light.js stale. Đó KHÔNG phải lỗi của file tôi sở hữu: `node --check js/data/q-frontend.js` OK, `check-owned.js` → OK, và validate không có lỗi nào ở frontend-050/051/052 hay q-frontend.js. Baseline `bash scripts/verify-staged.sh HEAD` → OK. Khi q-microservices.js được sửa, build/validate toàn cục sẽ pass.
Reviewed-by: kilo (T4047R)
