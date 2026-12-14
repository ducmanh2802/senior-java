# T3594 — Đào sâu dự án (3/3): 6 câu tiếp theo vào js/data/q-scenario.js

Status: DONE
Agent: (free)
After: T3593
Owns: `js/data/q-scenario.js`

## Việc cần làm
Đọc **tasks/T3592-project-deepdive-1.md**: cùng định dạng, cùng cấu trúc đáp án 8 phần, cùng tag `'Đào sâu dự án'`, cùng cách kiểm tra. Đọc các câu đã có tag đó để không trùng ý; id nối tiếp.
6 loại dự án: Hệ thống tìm kiếm (Elasticsearch, đồng bộ dữ liệu từ DB) — senior; Hệ thống chấm điểm/khuyến mãi nhiều rule (rule engine, Strategy, cấu hình động) — mid; Hệ thống đa tenant SaaS (tách dữ liệu, quota, noisy neighbor) — senior; Ứng dụng có AI/LLM (RAG, chi phí token, timeout, đánh giá chất lượng) — senior; Hệ thống bảo mật cao (PII, mã hoá, audit, phân quyền, pentest) — senior; Sự cố lớn nhất bạn từng xử lý (kể theo post-mortem, vai trò incident commander) — lead.

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
Thêm scenario-237..242 vào js/data/q-scenario.js (tìm kiếm Elasticsearch đồng bộ từ DB — senior; khuyến mãi nhiều rule/rule engine/Strategy/cấu hình động — mid; SaaS đa tenant tách dữ liệu/quota/noisy neighbor — senior; ứng dụng AI/LLM RAG/chi phí token/timeout/đánh giá chất lượng — senior; hệ thống bảo mật cao PII/mã hoá/audit/phân quyền/pentest — senior; sự cố lớn nhất theo post-mortem với vai trò incident commander — lead), cùng định dạng 8 phần và tag 'Đào sâu dự án' như T3592/T3593, có đoạn giải thích thuật ngữ lần đầu xuất hiện cho người mới. Đã chạy build-light-index.js (scenario-237..242 có trong index-light), node --check OK, validate theo file q-scenario.js không còn lỗi của file này, check-owned: OK. validate toàn bộ hiện chỉ còn lỗi markup trong js/data/q-english.js (english-315..318, file đang sửa dở bởi agent khác trong worktree dùng chung, không thuộc task này) và cảnh báo cũ related-index/search-index/path.js.
Reviewed-by: kilo (T3594R)
