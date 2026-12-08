# T3413R — Fact-check nội dung mới của T3413

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3413 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Fixed 2 validation errors in js/data/q-english.js (new questions from T3413):

1. **english-301**: Inline code `{{if (flags.isEnabled("new-checkout", user)) { ... } else { ... }}}` contained nested braces that would render incorrectly. Changed to a proper `~~~java` code block.

2. **english-302**: Korean character "느린" (meaning "slow") appeared in the tracing step description. Replaced with Vietnamese "chậm nhất".

No technical correctness issues found in the 4 new questions (english-299 through english-302). Content is accurate for Java 17/21, ConcurrentHashMap internals, feature flag patterns, and tail latency diagnosis.

Other validation errors shown are pre-existing in files not owned by this task.
