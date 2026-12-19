# T4088R — Fact-check nội dung mới của T4088

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4088 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-banking-049: xoá `banking-005` khỏi `related` vì id không tồn tại trong `js/data/q-banking.js` (validator: related phải là câu hỏi thật). Giữ `banking-002`.
- lesson-banking-049 / lesson-banking-050: kiểm tra kỹ thuật (kế toán kép Nợ=Có, suspense, txId idempotency, append-only reversal, cửa sổ T+1, phân loại MATCHED/AMOUNT_MISMATCH/MISSING_*/LATE_SETTLED/SETTLED_EARLY/DUPLICATE_REF), sơ đồ ~~~flow, markup, mã Java tham khảo và starter — không còn lỗi kiến thức.
- `node scripts/build-light-index.js` → OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/test-lessons.js` → lesson-banking-049 20/20, lesson-banking-050 8/8; `node scripts/check-owned.js tasks/T4088R-review.md` → OK.
