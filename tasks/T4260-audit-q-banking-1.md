# T4260 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: kilo (T4260)
Owns: `js/data/q-banking.js`
Audit-ids: banking-111 banking-112 banking-113 banking-114 banking-115 banking-116 banking-117 banking-118 banking-119 banking-120
Verified: node --check OK, node scripts/build-light-index.js OK, node scripts/validate.js OK — không có lỗi, check-owned: OK

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-banking.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4260-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-111 | không lỗi | - |
| banking-112 | không lỗi | - |
| banking-113 | không lỗi | - |
| banking-114 | không lỗi | - |
| banking-115 | không lỗi | - |
| banking-116 | không lỗi | - |
| banking-117 | không lỗi | - |
| banking-118 | Lua token bucket sai: `SET ... EX 300` reset TTL mỗi request (key không bao giờ hết hạn khi traffic liên tục), không refill theo timestamp, không khớp mô tả token bucket | Đổi sang token bucket Lua đúng (HMGET tokens/ts, refill theo now-ts, HSET, PEXPIRE, không reset TTL); cập nhật câu "Refill..." theo {{ts}} |
| banking-119 | `note Orchestrator -> Shard1:` / `note Orchestrator -> Shard2:` bị parser hiểu là note trên 1 actor, không range | Giữ actors mới (Client|Orchestrator|Shard1|Shard2); đổi note về range `note Orchestrator..Shard1:` / `..Shard2:` (parseSeq: over [1,2], [1,3]) |
| banking-120 | không lỗi | - |
Reviewed-by: kilo (T4260)

Re-verified lại lần này (2026-12-23): 10/10 id đọc bằng `qtool show`; banking-118 Lua token bucket đúng (HMGET tokens/ts, refill theo `now - ts`, HSET, PEXPIRE, không reset TTL); banking-119 note dùng range `..` với actors đủ. Kiểm tra cấu trúc: mọi `### Trả lời mẫu` 150–220 từ, không heading trùng, không CJK/backtick, `~~~seq` actor khớp. `node --check` OK, `build-light-index.js` OK, `validate.js` → OK, `check-owned` → OK.
