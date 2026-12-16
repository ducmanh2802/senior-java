# T3845R — Fact-check nội dung mới của T3845

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3845 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 2 bài học mới của T3845 trong `js/data/lessons-jpa.js` (diff HEAD chỉ thêm lesson-jpa-039 flush modes và lesson-jpa-040 lock modes; nội dung 001–038 tại HEAD không động):
- lesson-jpa-039: FlushModeType AUTO/COMMIT/MANUAL, flush trước query có thể bị ảnh hưởng, COMMIT không flush tự động, MANUAL thủ công, @Transactional(readOnly=true) → MANUAL/COMMIT + bỏ snapshot/dirty checking. Cơ chế và ví dụ đúng kỹ thuật.
- lesson-jpa-040: 6 LockModeType, OPTIMISTIC kiểm tra version lúc flush, OPTIMISTIC_FORCE_INCREMENT ép tăng version, PESSIMISTIC_READ FOR SHARE, PESSIMISTIC_WRITE FOR UPDATE, Oracle chỉ có FOR UPDATE. Cơ chế và ví dụ đúng kỹ thuật.
- Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không `${` trong template literal), `node --check` OK.
- node scripts/build-light-index.js → OK; node scripts/validate.js → OK — không có lỗi.; node scripts/test-lessons.js → 686/686 OK; node scripts/check-owned.js → OK.
- Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không commit.
