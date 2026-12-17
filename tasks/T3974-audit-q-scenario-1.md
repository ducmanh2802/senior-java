# T3974 — Rà soát chất lượng 10 câu hỏi trong q-scenario.js (chủ đề scenario)

Status: DONE
Agent: free
Owns: `js/data/q-scenario.js`
Audit-ids: scenario-011 scenario-012 scenario-013 scenario-014 scenario-015 scenario-016 scenario-017 scenario-018 scenario-019 scenario-020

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
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3974-audit-q-scenario-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| scenario-011 | Trả lời mẫu 142 từ (dưới 150) | Bổ sung 2 ý: chọn kích thước part theo độ trễ/băng thông và checksum/ListParts để resume đúng chỗ |
| scenario-012 | Trả lời mẫu 146 từ (dưới 150) | Bổ sung ghi run_id và kiểm tra số dòng đầu vào/ra để phát hiện job chạy âm thầm |
| scenario-013 | Không lỗi | — |
| scenario-014 | follow chỉ 1 câu (mục 6 khuyến nghị 2–3) | Thêm follow thứ 2: rollback canary không ảnh hưởng phiên đã có của người dùng |
| scenario-015 | Trả lời mẫu 139 từ (dưới 150) | Bổ sung so sánh metrics trước/sau khi hạ limit và đặt limit theo đỉnh thật |
| scenario-016 | "menu" là từ rác; "lần theo" sai ngữ pháp | Đổi thành "một leak rất kín đáo ... phát hiện sớm" và "nhận diện object" |
| scenario-017 | Không lỗi | — |
| scenario-018 | Không lỗi | — |
| scenario-019 | "HPA min replica tăng theo schedule" chưa rõ cơ chế | Ghi rõ tăng minReplicas theo lịch bằng CronJob/KEDA, không trông chờ HPA tự tăng |
| scenario-020 | Nêu MoMo hỗ trợ idempotency header khi chưa chắc API | Hạ thành ví dụ Stripe Idempotency-Key, cổng khác dùng khoá request riêng; tip đổi thành "một gateway thanh toán" |

Kiểm tra: `node --check js/data/q-scenario.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3974-audit-q-scenario-1.md` → `check-owned: OK`. Số object 260 trước/sau bằng nhau; chỉ đổi nội dung của 7 id trên, không thêm/bỏ id.
Reviewed-by: kilo (T3974R)
