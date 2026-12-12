# T3583 — 6 câu phỏng vấn Clean code / SOLID / Design pattern vào js/data/q-patterns.js

Status: DONE
Agent: (free)
Owns: `js/data/q-patterns.js`

## Việc cần làm
Topic mới `patterns` (file đang rỗng). Thêm `patterns-001..006` theo AGENTS.md mục 4–6 và 13 (level: 2 mid, 3 senior, 1 lead). Đọc `q-architecture.js`/câu có tag SOLID trong ngân hàng để **không trùng ý** (`node scripts/qtool.js list <file>`, grep tag).
Chủ đề:
1. Code review: bạn nhìn vào đâu để nói một đoạn code "không clean"? (code smell cụ thể, ưu tiên cái nào) — mid
2. Refactor một method 300 dòng trong dự án legacy không có test: các bước an toàn (characterization test, extract method, strangler) — senior
3. SOLID: ví dụ vi phạm Open/Closed và Dependency Inversion trong service Spring và cách sửa — senior
4. Strategy vs if-else/switch vs enum có method: khi nào chọn cái nào — mid
5. Proxy/Decorator trong Spring: vì sao `@Transactional` gọi nội bộ (self-invocation) không chạy — senior
6. Khi nào design pattern thành over-engineering; cách bạn ngăn team lạm dụng abstraction — lead

Mỗi đáp án **có ít nhất một sơ đồ** `~~~flow` hoặc `~~~seq` minh hoạ (cấu trúc class trước/sau hoặc luồng gọi), code trước/sau ngắn, `### Ví dụ đời thực`, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:`. `refs` 2–4 link, ưu tiên ≥ 1 video; **chạy `node scripts/check-links.mjs js/data/q-patterns.js`**, bỏ link lỗi.

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes

- Đã thêm `patterns-001..006` vào `js/data/q-patterns.js` (2 mid, 3 senior, 1 lead), đúng 6 chủ đề của task. Mỗi câu: mở đầu **Tóm tắt:**, giải thích thuật ngữ lần đầu xuất hiện, ít nhất một sơ đồ `~~~flow`/`~~~seq` hợp lệ, code trước/sau, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn`, `### Lỗi hay gặp`, `> Senior tip:`, 3 `follow`, `tags`, 3 `refs` (mỗi câu có một video).
- File trước khi làm đã chứa bản nháp hỏng cú pháp (backtick vỡ template literal, refs nhúng trong đáp án, nhãn flow dùng ký tự xuống dòng và quá 40 ký tự, thiếu follow/tags, một chữ Devanagari lọt). Đã viết lại sạch, giữ các ý tốt; trong lúc chạy file bị một tiến trình ngoài ghi đè ngược về bản hỏng lúc 21:42 nên đã viết lại lần hai và chốt md5 `840024a0e45dccb729c23b80e6b8f1ef`.
- Đã đối chiếu các câu SOLID/Strategy/Proxy/code-smell trong `q-system-design.js` để tránh trùng: câu này đi theo góc code review và chọn pattern (ví dụ chính: giảm giá theo loại khách, gửi thông báo theo kênh, sửa self-invocation bằng tách bean/ObjectProvider/TransactionTemplate).
- `node scripts/check-links.mjs q-patterns.js`: 18 link, hỏng 0, cảnh báo 0 (đã thay 2 link 404 ban đầu và chỉnh title video khớp oEmbed).
- `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` toàn bộ không có lỗi nào thuộc `q-patterns.js` (topic patterns hiện 6 câu). Validate vẫn báo lỗi ở file của agent khác đang sửa song song trong cùng worktree (`labs-incident.clean.js` chưa khai báo manifest, ký tự Hàn trong `q-english.js`, sơ đồ flow ở `q-scenario.js` scenario-228, index-light cũ do dữ liệu chung liên tục thay đổi) — ngoài phạm vi sở hữu của task này, không tự sửa.
- `node scripts/check-owned.js tasks/T3583-q-patterns-1.md` → `check-owned: OK (js/data/q-patterns.js)`.
- Lưu ý cho integrator: `validate.js` toàn repo mất khoảng 8-10 phút chủ yếu ở `check-ckad` (~455 giây), không phải do file này.
Reviewed-by: kilo (T3583R)
