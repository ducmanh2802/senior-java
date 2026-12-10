# T3418R — Fact-check nội dung mới của T3418

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3418 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review 3 câu hỏi mới (modern-095, modern-096, modern-097):
- modern-095: Record làm DTO, compact constructor validation, with-er pattern cho PATCH — đúng kỹ thuật Java 16+
- modern-096: Sealed interface + switch pattern matching cho payment result, exhaustiveness, guard when, retry exponential backoff — đúng kỹ thuật Java 17+/21
- modern-097: SequencedMap (LinkedHashMap) cho audit log/event sourcing, firstEntry/lastEntry/reversed/pollFirstEntry, Stream.toList() bất biến — đúng kỹ thuật Java 21
Không phát hiện lỗi kỹ thuật, lỗi markup, hay chữ nước ngoài lẫn vào. Chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → OK.
