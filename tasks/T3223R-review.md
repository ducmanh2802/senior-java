# T3223R — Fact-check nội dung mới của T3223

Status: DONE
Agent: opencode
Owns: `js/data/quiz-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3223 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
- `node scripts/validate.js js/data/quiz-autotest.js` → không phát hiện lỗi schema mới trong file của tác giả.
- `node scripts/check-owned.js tasks/T3223R-review.md` → `check-owned: OK`
- `node --check js/data/quiz-autotest.js` → syntax OK

## Notes
- Reviewed T3223 new content (git diff HEAD js/data/quiz-autotest.js). 
- Fixed 1 technical error: qz-autotest-001 explain bullet corrected from "Locator luôn chờ đến khi action hoặc assertion thỏa" to "action/assertion của Playwright tự chờ đến khi phần tử sẵn sàng" (cơ chế nói ngược). 
- Các thay đổi khác trong file đã tuân thủ đúng quy ước schema (id duy nhất, option 4 không trùng, answer trong phạm vi 0-3, explainer không chứa backtick/${ chưa escape), và validate qua file của tác giả không báo lỗi mới. 
- Các lỗi pre-existing khác (q-soft.js ký tự lạ, lessons-testing.js related-id không tồn tại) nằm ngoài file tác giả sở hữu, không tác động đến tính đúng đắn của nội dung tác giả.
- `node scripts/validate.js js/data/quiz-autotest.js` trả về chỉ các cảnh báo về related-index.js, search-index.js, index-light.js cũ do dữ liệu tổng thể thay đổi (không phải lỗi của file này).
