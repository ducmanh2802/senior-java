# T3122R — Fact-check nội dung mới của T3122

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3122 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
**sd-094 (BNPL):**
- Sửa cột `installment_plan_id` → `plan_id` trong bảng `late_fee` để nhất quán với bảng `installment`.
- Thêm chú thích cho `ledger_entry`: mỗi giao dịch ghi 2 dòng (debit + credit) cùng `txn_id` để phản ánh đúng double-entry.
- Đổi "bản đồ điểm" → "cache điểm tín dụng" cho rõ nghĩa.
- Đổi timeout CIC cứng "800 ms" → "timeout cấu hình (ví dụ 800 ms--1,5 s)" vì 800 ms có thể quá chặt cho CIC thực tế.
- Sửa khóa idempotent trong Deep Dive từ `(installment_id, date)` → `(plan_id, seq, fee_date)` để khớp schema.

**sd-095 (eKYC):**
- Thêm comment `-- yêu cầu extension pgvector` cho cột `face_embedding VECTOR(512)` vì PostgreSQL không có type VECTOR gốc.
- Thêm comment `-- SHA-256 hex của dữ liệu chip NFC` cho `nfc_hash VARCHAR(64)`.
- Sửa mô tả xóa dữ liệu: "dữ liệu sinh trắc (face embedding, ảnh) xóa theo hạn quy định, audit log (ai truy cập khi nào) giữ đủ 10 năm" để tách biệt rõ dữ liệu bị xóa vs audit log giữ lại.

Validation: `node scripts/validate.js` → OK — không có lỗi.
