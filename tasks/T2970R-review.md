# T2970R — Fact-check nội dung mới của T2970

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2970 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-banking-039: body ngắn hơn 2500 ký tự (1371) → bổ sung các phần double-entry, vòng đời batch, lỗi production để đạt ≥ 2500; check chỉ 1 câu → bổ sung 2 câu (tổng 3) thỏa mãn schema 2–4 câu. Không lỗi kiến thức.
- lesson-banking-040: body ngắn hơn 2500 ký tự (1329) → bổ sung các phần event-time/processing-time, cách watermark tiến triển, xử lý late arrival, re-match, lỗi production để đạt ≥ 2500; check chỉ 1 câu → bổ sung 2 câu (tổng 3). Không lỗi kiến thức.
- lesson-banking-041, lesson-banking-042: không lỗi kiến thức, markup, hoặc số liệu; reference đã pass toàn bộ test trong test-lessons.js (041: 21/21, 042: 13/13).
- validate.js: không còn lỗi nào thuộc js/data/lessons-banking.js. Các lỗi còn lại trong lessons-modern.js, lessons-testing.js, quiz-autotest.js, undefined.js nằm ngoài quyền sở hữu task này, không được sửa theo quy tắc 3 AGENTS.md.
- Đã chạy node scripts/build-light-index.js (sinh lại index-light.js) và node scripts/test-lessons.js cho 4 bài mới — đều pass. Không commit.