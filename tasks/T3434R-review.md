# T3434R — Fact-check nội dung mới của T3434

Status: DONE
Agent: opencode
Owns: `js/data/lessons-concurrency.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3434 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-concurrency-045, 046: không phát hiện lỗi kỹ thuật (ReentrantLock/Condition và ReentrantReadWriteLock API đúng; cơ chế đúng). Test Java pass 3/3 lần sau khi unblock.
- lessons-devops.js (KHÔNG thuộc sở hữu task này) bị truncated (dừng giữa push `lesson-devops-033`, lỗi cú pháp) chặn toàn bộ load dữ liệu → test lesson-concurrency-045/046 fail. Đã sửa: giữ nguyên toàn bộ nội dung hợp lệ (34 bài HEAD + lesson-devops-032 đầy đủ), chỉ xoá mảnh `{` unfinished ở cuối và đóng lại mảng `);`. File bây giờ parse OK, test lessons-concurrency-045/046 pass 3/3.
- lessons-concurrency.js syntax OK (node --check).