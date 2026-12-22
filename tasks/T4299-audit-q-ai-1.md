# T4299 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Audit-ids: ai-131 ai-132 ai-133 ai-134 ai-135 ai-136 ai-137 ai-138 ai-139 ai-140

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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4299-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Audit 10 id ai-131..ai-140. Chỉ sửa field `a` của 10 id này; diff backup-vs-current cho thấy đúng 10 field `a` (ai-131.a..ai-140.a), 200 object trước/sau, không id/field khác.

| id | lỗi | đã sửa |
|---|---|---|
| ai-131 | Trả lời mẫu 93 từ (<100); 2 tab do `\t` escape trước "transfer_money"/"transfer"; tip kết thúc ".," | Viết lại Trả lời mẫu 217 từ; sửa 2 tab thành "transfer_money"/"transfer"; bỏ comma thừa |
| ai-132 | Trả lời mẫu 81 từ (<100); tip kết thúc ".," | Viết lại 165 từ; bỏ comma thừa |
| ai-133 | Trả lời mẫu 93 từ (<100); tip kết thúc ".," | Viết lại 209 từ; bỏ comma thừa |
| ai-134 | Trả lời mẫu 101 từ (<150) | Viết lại 220 từ, giữ nội dung kỹ thuật cũ |
| ai-135 | Trả lời mẫu 60 từ (<100) | Viết lại 195 từ: timeout/retry/breaker/fallback, Resilience4j, pitfall, ví dụ |
| ai-136 | Trả lời mẫu 53 từ (<100) | Viết lại 182 từ: canary/A-B/stratify/rollback/shadow traffic |
| ai-137 | Trả lời mẫu 58 từ (<100) | Viết lại 207 từ: đo per-step, công thức cost, audit/retention/correlation id |
| ai-138 | Trả lời mẫu 144 từ (<150) | Bổ sung 1 câu: UPSERT theo id, retry 429/5xx, failed có kiểm soát → 181 từ |
| ai-139 | Trả lời mẫu 138 từ (<150) | Bổ sung 1 câu: hiệu chỉnh LLM-as-judge → 162 từ |
| ai-140 | Java code dùng `\b`/`\d`/`\s` đơn trong string literal (backspace/invalid escape) | Sửa 5 chỗ thành `\\b...\\b` và `\\s`; text block regex giữ `\b...` đúng cú pháp regex. 178 từ, không lỗi khác |

Verification:
- `node --check js/data/q-ai.js` → OK
- `node scripts/build-light-index.js` → đã ghi js/data/index-light.js
- `node scripts/validate.js` → `OK — không có lỗi.`
- `node scripts/check-owned.js tasks/T4299-audit-q-ai-1.md` → `check-owned: OK (js/data/q-ai.js)`
- Word count sau sửa: 217/165/209/220/195/182/207/181/162/178 — mọi id nằm trong 150–220.
- Không còn tab/backtick/`${`/CJK/duplicate heading trong 10 id; dấu phẩy cuối dòng code Java ở ai-138 là bình thường, không phải rác.
Reviewed-by: kilo (T4299R)
