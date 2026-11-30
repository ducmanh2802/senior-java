# T3005R — Fact-check nội dung mới của T3005

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3005 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã review toàn bộ nội dung mới T3005 trong `js/data/quiz-gaps.js`: 20 câu trắc nghiệm mới (qz-frontend-093 → qz-frontend-112, topic `frontend`). Không trùng id (HEAD chỉ có tới qz-frontend-092).
- Kiểm tra kỹ thuật: tất cả đáp án, giải thích, markup đúng (Vue reactivity/module singleton, keep-alive lifecycle, Promise.all/allSettled, CORS expose-credentials, idempotency POST, race-condition fetch, deep-watch batching, v-model prop readonly, toRef, SPA đường dẫn tương đối, cache asset/index.html). Không có lỗi kỹ thuật, markup, hay chữ nước ngoài cần sửa.
- `node scripts/validate.js`: không báo lỗi nào cho `quiz-gaps.js` (schema hợp lệ, không trùng id).
- Còn lại các lỗi validate (`q-devops.js` cú pháp, `lessons-*.js`, `path.js`, `projects.js`, `index-light.js` cũ) nằm ở file **KHÔNG do task này sở hữu** → theo AGENTS.md quy tắc 3 không được sửa. `build-light-index.js` không thể chạy lại (crash ở `q-devops.js` trong `loadSources` trước khi ghi file), nên `index-light.js` vẫn cũ — chặn bởi file ngoài phạm vi task, không do `quiz-gaps.js`.
