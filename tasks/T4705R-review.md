# T4705R — Fact-check nội dung mới của T4705

Status: DONE
Agent: opencode
Owns: `js/data/lessons-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4705 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review toàn bộ nội dung mới của T4705 trong js/data/lessons-frontend.js (lesson-frontend-007: Vue 3 reactivity + Pinia; lesson-frontend-008: virtual scroll 10.000 dòng).
- Không tìm thấy lỗi kiến thức (mechanism/flag/mặc định/sai số liệu): Proxy track/trigger, ref/reactive, computed/watch/watchEffect, v-model, vòng đời SSR, Pinia SSR/$reset, key v-for, công thức cửa sổ dòng cố định + động, keyset pagination, debounce/AbortController đều đúng.
- Không có ký tự Trung/Nhật/Hàn, backtick, HTML thô, hoặc fence ~~~ bị lỗi (validate.js đã kiểm tra ~~~flow của bài 007).
- Lỗi markup/lỗi Java: không có; `node scripts/test-lessons.js lesson-frontend-007` (4/4) và `lesson-frontend-008` (7/7, 6/6) đều pass.
- `node scripts/validate.js` → OK — không có lỗi khi chạy trước (đã rebuild index-light.js). Lần chạy cuối toàn repo báo lỗi chỉ ở file của agent khác đang làm song song (algo.js algo-183 field lạ "reference", lessons-osnet.js 024/025 body thiếu ký tự) — không thuộc file tôi sở hữu.
- `node scripts/check-owned.js tasks/T4705R-review.md` → check-owned: OK.
