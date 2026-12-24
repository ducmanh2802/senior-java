# T4260 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: kilo (T4260)
Owns: `js/data/q-banking.js`
Audit-ids: banking-111 banking-112 banking-113 banking-114 banking-115 banking-116 banking-117 banking-118 banking-119 banking-120
Verified: `node --check js/data/q-banking.js` OK; `node scripts/qtool.js check js/data/q-banking.js <10 id>` OK (4 lỗi ở file KHÁC, không phải của tôi); `node scripts/check-owned.js tasks/T4260-audit-q-banking-1.md` → `check-owned: OK`; `node scripts/build-light-index.js` OK (ghi lại `js/data/index-light.js`). Repo-wide `validate.js` còn 4 lỗi ở file khác ngoài quyền sở hữu (xem Notes) — không sửa theo luật 3; `q-banking.js`/10 id có 0 lỗi.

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
`node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js` OK; `node scripts/check-owned.js tasks/T4260-audit-q-banking-1.md` → `check-owned: OK`; `node scripts/validate.js` — `q-banking.js`/10 id 0 lỗi, còn 4 lỗi ở file khác ngoài quyền sở hữu (xem Notes), không sửa theo luật 3.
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
| banking-119 | actors Shard1 Ledger / Shard2 Ledger không khớp mũi tên/note Shard1/Shard2 (parser báo thiếu actor; range note không khớp actor) | Actors thành Client/Orchestrator/Shard1/Shard2; note giữ range note Orchestrator..Shard1: / ..Shard2: và giờ khớp actor |
| banking-120 | không lỗi | - |
Reviewed-by: kilo (T4260)

Re-verified lại lần này (2026-12-24): 10/10 id đọc bằng `qtool show`; banking-118 Lua token bucket đúng (HMGET tokens/ts, refill theo `now - ts`, HSET, PEXPIRE, không reset TTL); banking-119 actors `Client|Orchestrator|Shard1|Shard2` và note dùng range `..` (`..Shard1`, `..Shard2`). Đếm thật `### Trả lời mẫu`: 111=188, 112=170, 113=179, 114=184, 115=177, 116=172, 117=154, 118=179, 119=171, 120=175 từ (đều 150–220). Script cấu trúc tự kiểm 10/10: không CJK/backtick/`${`/`+- `/heading trùng, đủ Tóm tắt/Ví dụ đời thực/Senior tip/follow=3, mọi `~~~seq` actors đủ và mũi tên/note khớp (117: Client|PaymentSvc|LedgerSvc|CoreBank|CardNetwork; 119: Client|Orchestrator|Shard1|Shard2). `node --check` OK, `qtool check` OK (4 lỗi là file khác), `check-owned` → OK. Số object q-banking.js trước/sau bằng nhau (171 object banking; diff chỉ sửa nội dung 118/119, không thêm/xoá object).

### Repo-wide validate — lỗi ngoài quyền sở hữu (không sửa)
Lúc re-check lần này (2026-12-24): `node scripts/build-light-index.js` OK (ghi lại `js/data/index-light.js`); `node scripts/validate.js` còn 4 lỗi, TẤT cả ở file khác, `q-banking.js`/10 id không có lỗi nào. Không sửa theo luật 3:
- `js/data/quiz-autotest.js.orig`: file `.orig` không được khai báo trong `js/core/data-manifest.js` (file dự phòng tồn tại; cần owner dọn/ignore).
- `js/data/lessons-spring.js` (owner T1265/T1283): `lesson-spring-043.body` sơ đồ `~~~flow` nhãn dòng 9 dài 41 ký tự (max 40); `lesson-spring-044.exercises[0]` thiếu `explain`; `lesson-spring-044.body` có ký tự lạ `배경` (Hàn) — phải viết lại.
