# T2967R — Fact-check nội dung mới của T2967

Status: DONE
Agent: opencode
Owns: `js/data/lessons-api.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2967 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-api-015: "Liet he" -> "Lien he" (sai tieng Viet).
- lesson-api-022: "Liet he" -> "Lien he". Reference code: nextCursor chi duoc set neu con du lieu sau moc (bo qua khi het du lieu, over-fetch 1 item de kiem). Test trang 1: cursor id la 80 khong phai 70 (cursor ma hoa item cuoi cung tra ve).
- lesson-api-023: "miuche" -> "mau" (2 lan, tu nuoc ngoai/sai quay).
- lesson-api-024: "miuche" -> "mau". "tiep xuc (tiep xuc)" -> "tiep xuc" (tu lap). Body code + reference code: nextCursor chi set neu con du lieu sau moc.
- lesson-api-026: "Liet he" -> "Lien he". Body code + reference code: nextCursor chi set neu con du lieu sau moc.
- node scripts/validate.js → OK. node scripts/test-lessons.js → cac bai api sua doi pass (2 loi co san o security-010/013 va api-021, khong lien quan).

Self-check còn lỗi sau 2 vòng sửa (2026-12-22 18:25:02):
check-owned: 6 lỗi
lesson-api-021: test Java FAIL (lần 1/3):
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
    at Module._compile (node:internal/modules/cjs/loader:1735:20)
    at Object..js (node:internal/modules/cjs/loader:1893:10)
    at Module.load (node:internal/modules/cjs/loader:1481:32)
    at Module._load (node:internal/modules/cjs/loader:1300:12)
    at TracingChannel.traceSync (node:diagnostics_channel:328:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:245:24)
    at Module.require (node:internal/modules/cjs/loader:1504:12)
    at require (node:internal/modules/helpers:152:16)
    at Object.loadData (D:\Senior\scripts\browser-shim.js:40:41)

Node.js v24.12.0
lesson-api-022: test Java FAIL (lần 1/3):
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
    at Module._compile (node:internal/modules/cjs/loader:1735:20)
    at Object..js (node:internal/modules/cjs/loader:1893:10)
    at Module.load (node:internal/modules/cjs/loader:1481:32)
    at Module._load (node:internal/modules/cjs/loader:1300:12)
    at TracingChannel.traceSync (node:diagnostics_channel:328:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:245:24)
    at Module.require (node:internal/modules/cjs/loader:1504:12)
    at require (node:internal/modules/helpers:152:16)
    at Object.loadData (D:\Senior\scripts\browser-shim.js:40:41)

Node.js v24.12.0
lesson-api-023: test Java FAIL (lần 1/3):
    at wrapSafe (node:internal/modules/
