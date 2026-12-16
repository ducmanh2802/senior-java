# T3837R — Fact-check nội dung mới của T3837

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3837 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- Đã rà soát toàn bộ nội dung T3837 trong `js/data/quiz-gaps.js` (sql-009..020, sql-033/034, testing-009..020, ai-009..020, kotlin-009..020, banking-001..027, api-041..045, devops-124..133, frontend-033..162, remote-001..020, behavioral-015..089, english-023..027).
- Không có lỗi: không cần sửa gì. Nội dung về SQL (index, MVCC, EXPLAIN), testing, AI/LLM, Kotlin, banking, API, DevOps, frontend (Vue 3, Axios, CORS, Spring Boot SPA), remote, behavioral đều đúng kỹ thuật (Java 17/21, Spring Boot 3.x, PostgreSQL 15, Kafka 3.x).
- Các câu frontend-133..162 về Vue 3 (reactive/Proxy, computed lazy, watchEffect dependency, KeepAlive, watch multi-source, shallowRef vs ref, AbortController, CORS preflight, Nginx try_files, SPA fallback) đều mô tả đúng cơ chế thật.
- `node scripts/validate.js` → chỉ còn lỗi cũ ở `q-security.js` (security-149, security-155) không thuộc file này. `node scripts/check-owned.js tasks/T3837R-review.md` → OK.
- Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
