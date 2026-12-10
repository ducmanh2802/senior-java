# T3437R — Fact-check nội dung mới của T3437

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3437 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T3437 trong `js/data/quiz-gaps.js`: 10 câu trắc nghiệm frontend (qz-frontend-123 → qz-frontend-132, Vue 3 / SPA / CORS / axios). Kết quả: tất cả đáp án + giải thích đúng kỹ thuật (ref/reactive, computed/watch, key v-for, onUnmounted, axios refresh-token single-flight, CORS preflight Spring Security, SPA fallback, v-if/v-show, provide/inject). Không có lỗi kỹ thuật, markup, hay từ nước ngoài lẫn vào; `node --check js/data/quiz-gaps.js` OK. `node scripts/validate.js` không báo lỗi nào thuộc `quiz-gaps.js`.

Lỗi duy nhất của `validate.js`: `labs-thread.js: lỗi cú pháp/chạy (Unexpected identifier)` — file này không thuộc quyền sở nhiệm của task này (rule 3 AGENTS.md) và đã bị sửa bởi lần chạy trước (177 dòng chèn vs HEAD), nên không tự sửa; cần integrator xử lý riêng. Đã chạy `node scripts/build-light-index.js` để sinh lại index-light.js theo quy tắc mục 6 AGENTS.md.