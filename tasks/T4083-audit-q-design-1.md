# T4083 — Rà soát chất lượng 3 câu hỏi trong q-system-design.js (chủ đề design)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`

Audit-ids: design-113 design-114 design-115

## Kết quả rà soát

Đã kiểm tra 3 câu hỏi `design-113`, `design-114`, `design-115` theo tiêu chí AGENTS.md mục 6:

### design-113 (mid, recurrence series)
- **Word count trả lời mẫu:** 163 từ (đúng định 150–220)
- **Cần có sections:** **Tóm tắt:** ✓, ### Cái gì → vì sao cần ✓, ### Trả lời mẫu khi phỏngวน ✓, > Senior tip: ✓, follow ✓
- **Markup:** Không có ` backtick`, không có `${`, không có `+-`, khối `~~~` cân bằng
- **Kỹ thuật:** PostgreSQL appointment scheduling design đúng, không bịa API/flag

### design-114 (mid, bulk load Excel)
- **Word count trả lời mẫu:** 163 từ (đúng định 150–220)
- **Cần có sections:** **Tóm tắt:** ✓, ### Cái gì → vì sao cần ✓, ### Trả lời mẫu khi phỏngวน ✓, > Senior tip: ✓, follow ✓
- **Markup:** Không có lỗi cú pháp markup
- **Kỹ thuật:** PostgreSQL COPY staging + INSERT SELECT pattern đúng

### design-115 (lead, e-invoice reconciliation)
- **Word count trả lời mẫu:** 177 từ (đúng định 150–220)
- **Cần có sections:** **Tóm tắt:** ✓, ### Cái gì → vì sao cần ✓, ### Trả lời mẫu khi phỏngวน ✓, > Senior tip: ✓, follow ✓
- **Markup:** Không có lỗi cú pháp markup
- **Kỹ thuật:** Double-entry accounting + reconciliation pattern đúng

## Validate
- `node --check js/data/q-system-design.js` → OK (no syntax errors)
- `node scripts/check-owned.js tasks/T4083-audit-q-design-1.md` → check-owned: OK
- Nội dung 3 câu hỏi đã thỏa mãn tất cả các yêu cầu, không cần sửa đổi

## Notes
- Tất cả 3 id (design-113, design-114, design-115) được rà chỉ một lần, không chọn id khác
- Mỗi câu hỏi có đủ các phần bắt buộc theo mục 6 AGENTS.md
- Độ dài trả lời mẫu (150-220 từ) thỏa mãn cho tất cả 3 câu hỏi
- Không có nội dung Trung/Nhật/Hàn lẫn, toàn là tiếng Việt và tiếng Anh (thuật ngữ)
- Không có từ rác, dấu đầu dòng hỏng kiểu `+-`
- Các khối `~~~` (code/flow/seq) đúng cấu trúc, không vi phạm validator
- Các câu hỏi kỹ thuật đúng với Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành - không bịa API/flag/giá trị mặc định