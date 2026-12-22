# T4279 — Rà soát chất lượng 10 câu hỏi trong q-ai.js (chủ đề ai)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Audit-ids: ai-101 ai-102 ai-103 ai-104 ai-105 ai-106 ai-107 ai-108 ai-109 ai-110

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
`node --check js/data/q-ai.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4279-audit-q-ai-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|----|-----|--------|
| ai-101 | `### Trả lời mẫu khi phỏng vấn` chỉ 143 từ (< 150) | Bổ sung nội dung về theo dõi chi phí theo tenant, latency p95 và cảnh báo spike → 196 từ |
| ai-102 | Lặp từ "đầu" ("từ đầu đầu"); trả lời mẫu 142 từ (< 150) | Sửa thành "từ đầu"; bổ sung kiểm thử định kỳ bằng yêu cầu xoá giả + nhật ký kiểm tra → 191 từ |
| ai-103 | không lỗi | — |
| ai-104 | không lỗi | — |
| ai-105 | `~~~seq` dùng actor "Payment Provider" nhưng khai báo chỉ có "Provider"; trả lời mẫu 134 từ (< 150) | Đổi tên actor thành "Provider" ở cả hai mũi tên; bổ sung TTL ngắn/scoped/rotation + secret riêng per API → 176 từ |
| ai-106 | `### Trả lời mẫu khi phỏng vấn` chỉ 108 từ (< 150) | Bổ sung static analysis cấm API nguy hiểm, timeout cứng do sandbox, audit log, dọn dẹp container → 169 từ |
| ai-107 | `### Trả lời mẫu khi phỏng vấn` chỉ 117 từ (< 150) | Bổ sung ước tính token bằng tokenizer local trước khi gọi LLM + kill switch là feature flag → 163 từ |
| ai-108 | `### Trả lời mẫu khi phỏng vấn` chỉ 135 từ (< 150) | Bổ sung postmortem tập trung quy trình không phải trách nhiệm cá nhân + 3 chỉ số alert bắt sớm sự cố → 189 từ |
| ai-109 | không lỗi | — |
| ai-110 | không lỗi | — |
Reviewed-by: kilo (T4279R)
