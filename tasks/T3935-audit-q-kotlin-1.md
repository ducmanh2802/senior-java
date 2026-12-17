# T3935 — Rà soát chất lượng 10 câu hỏi trong q-kotlin.js (chủ đề kotlin)

Status: DONE
Agent: (free)
Owns: `js/data/q-kotlin.js`
Audit-ids: kotlin-021 kotlin-022 kotlin-023 kotlin-024 kotlin-025 kotlin-026 kotlin-027 kotlin-028 kotlin-029 kotlin-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-kotlin.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-kotlin.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3935-audit-q-kotlin-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| kotlin-021 | Đáp án phỏng vấn 131 từ (<150) | Bổ sung test ranh giới Java trả null, log requestId không log dữ liệu nhạy cảm → 169 từ |
| kotlin-022 | không lỗi | — |
| kotlin-023 | Đáp án phỏng vấn 145 từ (<150) | Bổ sung internal mặc định, test nullable receiver và member trùng tên → 175 từ |
| kotlin-024 | Đáp án phỏng vấn 111 từ (<150) | Bổ sung all-open Entity, kotlin-jpa không chạy initializer, tránh @Transactional final → 152 từ |
| kotlin-025 | Đáp án phỏng vấn 112 từ (<150) | Bổ sung buffer/conflate/collectLatest, limitRate, tránh buffer vô hạn → 162 từ |
| kotlin-026 | Đáp án phỏng vấn 135 từ (<150) | Bổ sung ktlint/detekt, lập trình đôi, kế hoạch rollback module → 167 từ |
| kotlin-027 | không lỗi | — |
| kotlin-028 | Đáp án phỏng vấn 139 từ (<150) | Bổ sung tránh relaxed=true, gọi unmockkAll() sau mỗi test → 173 từ |
| kotlin-029 | không lỗi | — |
| kotlin-030 | không lỗi | — |
Reviewed-by: kilo (T3935R)
