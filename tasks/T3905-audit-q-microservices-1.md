# T3905 — Rà soát chất lượng 10 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-121 microservices-122 microservices-123 microservices-124 microservices-125 microservices-126 microservices-127 microservices-128 microservices-129 microservices-130

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-microservices.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3905-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-121 | `### Trả lời mẫu khi phỏng vấn` ~59 từ (< 100, phải ≥ 150) | Mở rộng lên ~165 từ, giữ nguyên nội dung, thêm trade-off batch/latency |
| microservices-122 | `### Trả lời mẫu khi phỏng vấn` ~62 từ (< 100, phải ≥ 150) | Mở rộng lên ~174 từ, giữ nguyên nội dung, thêm lý do consumer phải dedup |
| microservices-123 | Không lỗi (~185 từ) | Không lỗi |
| microservices-124 | Không lỗi (~165 từ) | Không lỗi |
| microservices-125 | Không lỗi (~200+ từ) | Không lỗi |
| microservices-126 | Không lỗi (~136 từ, trên ngưỡng 100) | Không lỗi |
| microservices-127 | Không lỗi (~200+ từ) | Không lỗi |
| microservices-128 | Không lỗi (~200+ từ) | Không lỗi |
| microservices-129 | Không lỗi (~137 từ, trên ngưỡng 100) | Không lỗi |
| microservices-130 | Không lỗi (~139 từ, trên ngưỡng 100) | Không lỗi |

Chú thích: `node scripts/validate.js q-microservices.js` → không lỗi schema. `node scripts/build-light-index.js` bị chặn bởi lỗi cú pháp trước đó trong `js/data/q-soft.js` (behavioral-136: template literal `a:` không đóng backtick, dòng 14423–14443) — file không thuộc task này, không được sửa theo Luật 3. `index-light.js` chưa sinh lại do cùng nguyên nhân.
