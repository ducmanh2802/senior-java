# T4092R — Fact-check nội dung mới của T4092

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4092 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã review toàn bộ 30 câu mới của T4092 trong `js/data/quiz-gaps.js`: qz-behavioral-110..119, qz-frontend-163..172, qz-remote-041..050.
- Không có lỗi kiến thức: Vue 3 ref/reactive, computed cache + watch side-effect, key trên component destroy lại instance, route params reuse không chạy lại onMounted, Axios 401 interceptor vòng lặp khi refresh cũng 401, CORS credentials không chấp nhận wildcard *, Spring Boot forward:/index.html giữ URL client-side — đều đúng. Không lỗi markup, multi-answer ghi "(Chọn 2)" khớp answer.length, id duy nhất & tăng dần, không sửa nội dung HEAD, không thêm/xoá mục.
- `node scripts/validate.js js/data/quiz-gaps.js`: không báo lỗi cho file này. `node scripts/check-owned.js tasks/T4092R-review.md`: check-owned: OK.
- Chặn full `node scripts/validate.js` in OK: `js/data/lessons-banking.js` dòng 1101 lỗi cú pháp (chuỗi hint chưa đóng) trong worktree (bản HEAD OK qua `git show`). File không sở hữu của task này → không sửa (quy tắc 3 AGENTS.md). Lỗi này crash `node scripts/build-light-index.js`, nên `js/data/index-light.js` còn cũ và validate full không in OK. Cần integrator sửa `lessons-banking.js` rồi sinh lại `index-light.js`.
