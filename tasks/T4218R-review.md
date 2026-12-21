# T4218R — Fact-check nội dung mới của T4218

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4218 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 4 câu hỏi mới của T4218 trong `js/data/q-english.js`: english-355 (múi giờ/lịch campaign), english-356 (eventual consistency offline-first), english-357 (ước lượng quy tắc giảm giá), english-358 (push back ngày ra mắt, staged rollout).

Không có lỗi kiến thức, markup, hoặc ký tự Trung/Nhật/Hàn trong các câu hỏi mới:
- id tăng dần (354→355→356→357→358), topic 'english' hợp lệ, level senior/senior/senior/lead, fields đúng schema (id, topic, level, q, a, follow×3, tags, lang:'en'), không thêm field lạ.
- Không có backtick và `${` trong nội dung đáp án (chỉ có backtick delimiter của template literal). Sơ đồ ~~~seq (english-356, english-358) parse được: 2–6 actor, mỗi bước ≤ 60 ký tự. Code block ~~~java cân bằng, ≤ 30 dòng, xuất đúng kết quả trong comment.
- Kỹ thuật đúng: Instant/ZonedDateTime UTC+7, SnapStart-ish không liên quan; eventual consistency + giá authoritative tại checkout + client-generated idempotency id; three-point estimate/PERT/decision log; feature flag + blast radius + gate go/no-go + kill switch, hash userId (floorMod) không hash requestId.
- `node --check js/data/q-english.js`: OK. `node scripts/check-owned.js tasks/T4218R-review.md`: check-owned: OK.

Chặn đạt `validate.js → OK` toàn repo: `js/data/quiz-ops.js` (file của task khác, đã bị lỗi cú pháp trong working tree, tại HEAD vẫn sạch) làm crash `build-light-index.js`, nên `index-light.js` báo cũ và validate không in OK. Lỗi này không tên file của T4218R. Theo quy tắc 3 AGENTS.md, không sửa file không sở hữu; đề xuất integator sửa `quiz-ops.js` rồi chạy `node scripts/build-light-index.js` + `node scripts/validate.js`.
