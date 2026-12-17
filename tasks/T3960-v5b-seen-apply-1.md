# T3960 — Gắn nhãn seen theo seen-map-1 (IR-15)

Status: DONE
Agent: claude
Owns: `js/data/q-api.js`, `js/data/q-java.js`, `js/data/q-devops.js`, `js/data/q-osnet.js`, `js/data/q-security.js`, `js/data/q-sql.js`
After: T3956

Đọc docs/drafts/plan-v5/seen-map-1.md. Với mỗi dòng CÓ url nguồn thật và câu gốc khớp rõ với câu trong ngân hàng: thêm field seen (AGENTS.md mục 13: {company, year, round?, url}) vào câu đó. Đây là ngoại lệ được phép sửa mục có sẵn: CHỈ thêm field seen, không đổi gì khác. Dòng không có url hoặc khớp mơ hồ thì bỏ và ghi vào Notes.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Claude làm (2026-12-18). Gắn seen (voz event-box 2023) cho: sql-047 (Ninjavan 2022, NAB 2023), osnet-039/022/043/038 (Rakuten 2022), osnet-037 + collections-001 (Got It 2023), collections-003 (NAB 2022), devops-008 (NAB 2023 — câu "git conflict giải quyết sao").
Bỏ (khớp mơ hồ): "Threading" (Ninjavan) → osnet-039; "DB indexing / xoay quanh index / Mô tả Index B-Tree" → sql-035 là câu composite index, không phải câu index cơ bản; "RPC vs Message Queue" → api-013 (câu so REST/gRPC/GraphQL); "HTTPS" → osnet-011 (TLS 1.2 vs 1.3); "java 8 + collections", "spring security" quá chung; "transaction, read lock, exclusive lock" → không có câu khớp đúng.
Năm Rakuten ghi 2022 (review ghi 2021/2022).
