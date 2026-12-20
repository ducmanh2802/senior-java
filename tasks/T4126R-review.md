# T4126R — Fact-check nội dung mới của T4126

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4126 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T4126 trong `js/data/quiz-gaps.js`: 10 câu trắc nghiệm topic `frontend` (qz-frontend-173 → qz-frontend-182, ref/reactive, watch vs computed, deep/immediate, v-for key index, onUnmounted dọn dẹp, axios interceptor rò rỉ token CDN, CORS simple request/preflight, credentials wildcard, SPA cache + fallback). Không tìm thấy lỗi kỹ thuật (API/flag bịa, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick/`${` trong template literal, cú pháp `~~~`/`###`/`-`/`>` hợp lệ), không chữ nước ngoài lạ (thuật ngữ kỹ thuật giữ nguyên tiếng Anh theo quy ước). Id tăng dần, multi/answer đúng format, topic `frontend` hợp lệ. Đã chạy `node scripts/build-light-index.js` (sinh lại index-light.js) và `node scripts/validate.js` → OK — không có lỗi. `node scripts/check-owned.js tasks/T4126R-review.md` → OK. Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.