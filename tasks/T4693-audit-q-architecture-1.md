# T4693 — Rà soát chất lượng 3 câu hỏi trong q-system-design.js (chủ đề architecture)

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/q-system-design.js`
Audit-ids: architecture-112 architecture-113 architecture-114

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-system-design.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-system-design.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4693-audit-q-architecture-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Rà soát architecture-112..114 trong js/data/q-system-design.js. Writer sửa bằng `qtool apply` (@@ fix), sau đó reviewer đối kháng sửa thêm 3 chỗ, cũng bằng `qtool apply`. Số object là 226 trước và sau. Không đổi id, không xoá mục. Đã chạy lại build-light-index.js nên js/data/index-light.js được sinh lại.

Đã kiểm với nguồn chính thức:
- Template MADR 4.0.0 (adr/madr, tag 4.0.0) có các mục: Context and Problem Statement, Decision Drivers, Considered Options, Decision Outcome > Consequences/Confirmation, Pros and Cons of the Options, More Information. Mục More Information có ghi "if/when it should be re-visited".
- Bài gốc của Nygard trên cognitect.com: Title/Context/Decision/Status/Consequences; status proposed/accepted/deprecated/superseded; độ dài 1–2 trang.
- RabbitMQ Streams có từ 3.9 (release notes 3.9.0, blog rabbitmq). Classic/quorum queue xoá message khi consume xong.

Số từ của Trả lời mẫu (tách theo khoảng trắng): 193 / 205 / 204.

| id | lỗi | đã sửa |
|---|---|---|
| architecture-112 | (1) Trả lời mẫu chỉ có 78 từ, lại gọi là "4 chỉ số DORA" dù chỉ số thứ 4 là coupling. (2) Ngưỡng "modular monolith thắng đến ~50 dev" (ở Tóm tắt và hàng bảng "≤ 50 dev / > 50 dev hoặc domain rõ") là số bịa. (3) Mục Ngưỡng suy thẳng "2+ chỉ số xấu → tách" mà không tìm nguyên nhân. (4) Ví dụ đời thực thiếu bước điều tra, trái với quy trình "tìm nguyên nhân trước" (reviewer phát hiện) | Writer: viết lại Tóm tắt và hàng bảng ở mức nguyên lý (một/vài team so với nhiều team cần deploy độc lập, không có ngưỡng số dev cứng); thêm bước tìm nguyên nhân vào mục Ngưỡng; viết lại Trả lời mẫu (3 chỉ số DORA + coupling lấy từ git log, 193 từ). Reviewer: thêm câu điều tra vào Ví dụ đời thực (CI/test đã có, conflict và incident dồn vào module payment, release phải xếp lịch chung, tức nghẽn ở release chung) |
| architecture-113 | (1) Trả lời mẫu chỉ có 72 từ. (2) Pitfall SAI: khuyên route theo request id hash thay cho user id. (3) Pha 0 shadow request ghi mà không cảnh báo side effect, và không bỏ field nhiễu khi diff. (4) Reconciliation so hash mà không chuẩn hoá và không kiểm lại, dễ ra mismatch giả. (5) Pha 2 mâu thuẫn: 50% user vẫn vào monolith nhưng monolith là read-only mirror, không nói request ghi đi đâu (reviewer phát hiện) | Writer: sửa pitfall thành route theo khoá ổn định (hash user id/tenant id); Pha 0 thêm bỏ field nhiễu và yêu cầu chạy không side effect; reconciliation thêm chuẩn hoá trước khi hash và kiểm lại sau một khoảng trễ ngắn; viết lại Trả lời mẫu. Reviewer: bullet Pha 2 nói rõ mọi request ghi của module được chuyển tiếp sang service mới, service mới ghi DB của mình rồi ghi tiếp sang bảng cũ, monolith chỉ đọc bảng đó làm đường lui; Trả lời mẫu thêm "và nhận mọi request ghi" (205 từ) |
| architecture-114 | (1) Trả lời mẫu chỉ có 81 từ. (2) Khung 7 mục bị gọi là "template MADR", trong khi đó là 5 mục của Nygard cộng 2 mục mở rộng. (3) RabbitMQ được ghi "no native replay", đã lỗi thời. (4) Ví dụ đời thực ngụ ý MongoDB không có ACID. (5) ADR mẫu ghi ngày 2026-03 mà vẫn chọn "Kafka 3.x" cho cluster mới (reviewer phát hiện) | Writer: đổi heading thành "khung Nygard mở rộng" và thêm đoạn đối chiếu tên mục MADR 4.0; sửa dòng RabbitMQ thành classic/quorum queue xoá message khi ack, replay cần Streams 3.9+; đổi lý do chọn PostgreSQL thành FK do DB đảm bảo + reporting bằng SQL (MongoDB có transaction từ 4.0); viết lại Trả lời mẫu (204 từ). Reviewer: sửa thành "Use Kafka 4.x (KRaft mode, no ZooKeeper) with 3 brokers, replication factor 3" |

Verify-failed: 2026-12-26 08:29:02
