# T3596 — Từ dự án maintain legacy sang job ngân hàng (2/2): 6 câu kỹ thuật vào js/data/q-scenario.js

Status: DONE
Agent: (free)
After: T3594
Owns: `js/data/q-scenario.js`

## Việc cần làm
Đọc **tasks/T3595-legacy-to-bank-1.md** (bối cảnh, tag `'Legacy sang ngân hàng'`, công ty hư cấu) và các câu tag `samsung`/`legacy`/`Đào sâu dự án` trong `q-scenario.js` để không trùng ý. Thêm 6 câu topic `scenario`, id nối tiếp, level 1 mid, 4 senior, 1 lead. Đây là phần **kỹ thuật** interviewer ngân hàng hỏi người từ dự án legacy:
1. Nâng hệ thống Java 8 / Spring 4 lên Java 17 / Spring Boot 3: lộ trình, javax → jakarta, thư viện hết hỗ trợ, rủi ro, cách chứng minh không vỡ (test, canary) — senior
2. Điều tra memory leak / CPU cao trên production không được restart tuỳ ý (ngân hàng, giờ giao dịch): jcmd, heap dump, GC log, thread dump, JFR — senior
3. Query chậm trên Oracle/PostgreSQL bảng giao dịch lớn: execution plan, index, partition, batch; kinh nghiệm legacy áp dụng sang core/kênh số — senior
4. Tách dần một module legacy thành service mới (strangler fig, anti-corruption layer, đồng bộ dữ liệu, chạy song song) — lead
5. Quy trình release/hotfix và change management: từ quy trình tập đoàn sang ngân hàng (CAB, rollback plan, feature flag, audit) — mid
6. Viết test cho code legacy để sửa an toàn (characterization test, seam, Testcontainers, mock hệ thống ngoài như core/ESB) — senior

Cấu trúc đáp án theo AGENTS.md mục 6 (3000–5000 ký tự): `**Tóm tắt:**`, cơ chế từng bước, ít nhất một `~~~flow` hoặc `~~~seq`, code ngắn ≤ 20 dòng có comment, bảng trade-off, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn` (nối kinh nghiệm legacy với nhu cầu ngân hàng), `> Senior tip:`. `refs` 1–3 link chính thức (docs.oracle.com, openjdk.org, docs.spring.io, postgresql.org), chạy `node scripts/check-links.mjs js/data/q-scenario.js`.

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
Added scenario-243..248 in q-scenario.js (6 questions, topic scenario): 243 senior nâng Java 8/Spring 4 → Java 17/Boot 3, 244 senior memory leak/CPU không restart, 245 senior query chậm Oracle/PostgreSQL, 246 lead strangler fig + ACL + CDC, 247 mid release/hotfix/CAB, 248 senior characterization test/seam/Testcontainers. All tagged 'Legacy sang ngân hàng', each with ~~~flow or ~~~seq, code ≤20 lines, trade-off table, Ví dụ đời thực, Trả lời mẫu, Senior tip, refs chính thức. Đã đọc T3595 + các câu legacy/Đào sâu dự án sẵn có (scenario-228, 221, 001...) để tránh trùng ý: 243 tập trung chứng minh không vỡ ở ngân hàng (đối soát từng đồng, canary, rollback), không lặp nguyên khung CV của 228.
Checks: node --check OK; node scripts/build-light-index.js OK; node scripts/validate.js → OK — không có lỗi (còn cảnh báo cũ related/search-index và path.js không thuộc phạm vi file này); node scripts/check-owned.js tasks/T3596-legacy-to-bank-2.md → OK; node scripts/check-links.mjs q-scenario.js → Links: 92, hỏng 0, cảnh báo 0. Không commit/push.

Reviewed-by: kilo (T3596R)
