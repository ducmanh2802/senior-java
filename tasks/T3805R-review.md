# T3805R — Fact-check nội dung mới của T3805

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3805 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới T3805 trong js/data/q-concurrency-jvm.js (concurrency-116, concurrency-117, concurrency-118).
- Không có lỗi kiến thức: code Java (bounded queue ReentrantLock+2 Condition, retry backoff+jitter+deadline, token bucket CAS AtomicReference), invariant, vòng while, signal/signalAll, logic backoff, race CAS, invariant token bucket đều đúng.
- Không lỗi markup: không có backtick, không có ${ trong template literal, cấu trúc ###/~~~java/bảng/> đúng.
- Không chữ nước ngoài lẫn ngoài thuật ngữ kỹ thuật (đúng quy ước AGENTS.md).
- Không thêm/xoá/sửa nội dung đã có ở HEAD.
- validate.js: không báo lỗi cho concurrency-116/117/118. LỖI duy nhất là q-security.js: security-145.a (tiêu đề ### thụt đầu dòng) — file không sở hữu, không sửa theo quy tắc 3 AGENTS.md.
