# T3281R — Fact-check nội dung mới của T3281

Status: DONE
Agent: opencode
Owns: `js/data/quiz-gaps.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3281 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

### js/data/quiz-gaps.js (được sở hữu bởi task này)
- Đã review toàn bộ diff (75+/75-, 25 hough). Tất cả thay đổi chỉ là từ vựng đáp án sai (thêm mệnh đề "nhưng..." vào các lựa chọn sai). Tất cả `answer` không đổi.
- Tất cả đáp án đúng kỹ thuật chính xác theo chuẩn Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x:
  - kotlin-016: when exhaustive với sealed interface ✓
  - banking-001/004/007/008/009/011/012/013/014/015/017/018/020/024/025 + lead: outbox, idempotency, cut-off, PCI-DSS PAN mask, maker-checker, PENDING+query, race condition, reconciliation unmatched queue, ledger append-only, ISO 8583/20022, inquiry/reversal, double-entry debit=credit ✓
  - behavioral-015/016/017/018/019: spike, báo sớm trade-off, own error postmortem, 1-1 trước, làm rõ yêu cầu ✓
  - english-023/024/025: flag risk, connection cut out, honest weakness ✓
- Không có lỗi kỹ thuật, lỗi markup, hay chữ nước ngoài trong file này.

### quiz-ccdv-1.js (KHÔNG được sở hữu bởi task này)
- validate.js báo LỖI: `qz-ccdv-139.explain` có ký tự lạ "藉口" (Trung/Nhật/Hàn/Nga).
- File này không nằm trong quyền sở hữu (Owns chỉ có quiz-gaps.js). Theo AGENTS.md mục 3, không được sửa file khác → ghi vào Notes, không tự sửa.
- Đây là chặn node scripts/validate.js → OK; cần integrator hoặc task sở hữu quiz-ccdv-1.js xử lý.
