# T4086R — Fact-check nội dung mới của T4086

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4086 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới của T4086 trong `js/data/sd-problems.js`: sd-134, sd-135, sd-136, sd-137.

Kết quả: KHÔNG có lỗi kiến thức, markup, hoặc ký tự lẫn ngôn ngữ trong 4 bài mới → không cần sửa `sd-problems.js`.
- sd-134 (chấm công đa cơ sở, senior): offline-first + idempotent theo `offline_id` (UNIQUE chặn trùng), clock skew (lưu `ts_device` + `ts_server`, ngưỡng 5 phút), `crosses_midnight` gán ca đêm qua nửa đêm cho ngày D, status `MISSING_IN`/`MISSING_OUT` không đoán giờ, phát hiện chấm hộ (cùng vân tay 2 máy cùng lúc / di chuyển không thể), dispute duyệt 2 lớp + audit trail, xuất lương chỉ từ `attendance_day` CONFIRMED. Số liệu (40k punch/ngày, peak 5k/giây, ~2,9 GB/năm, 5 năm ~14 GB, 250 máy) tự nhất quán.
- sd-135 (VietQR merchant, senior): QR tĩnh/động theo chuẩn EMVCo, webhook verify HMAC bắt buộc + idempotent theo `bank_txn_id`, matching parse `add_info` phân loại MATCHED/PARTIAL/OVERPAID/UNMATCHED, đối soát CAMT.053/MT940, giải ngân T+1/T+2 trừ MDR idempotent theo batch. Đúng kỹ thuật.
- sd-136 (ca làm việc linh hoạt tuân thủ luật lao động, lead): Luật Lao động Việt Nam — 48h/tuần, 12h nghỉ giữa 2 ca, OT 150% ngày thường / 200% cuối tuần / 300% ngày lễ, tối đa 40h OT/tháng, 200h/năm (ngoại lệ 300h/năm theo Điều 107.3). Đúng quy định.
- sd-137 (QR động trả góp, senior): instant credit check rule-based, vòng đời `QR.active → Purchase.approved → Installment.created → ... → Closed`, idempotency theo `txnId`, circuit breaker, retry 3 lần + reverse authorization, audit 7 năm. Đúng kỹ thuật.
- Kiểm tra kỹ thuật: không backtick, không `${`, không fences `~~~` trong nội dung mới (file nạp được, `node --check` qua), id `sd-134..sd-137` tăng dần không trùng, `kind: 'enterprise'` đã được dùng trong file, không ký tự Trung/Nhật/Hàn.

BLOCKER — `validate.js` không thể in `OK` do file KHÔNG thuở sở hữu T4086R:
- `js/data/lessons-banking.js` bị lỗi cú pháp JS (`{{txId + ":R"}}));` — template literal chưa đóng, nạp file thất bại). Nguyên nhân: nội dung bị cắt trong nhánh làm việc (không phải do T4086R). Theo luật 3 AGENTS.md không được sửa file không sở hữu.
- Lỗi dẫn đầu: `path.js` báo `lesson-banking-001..044` không tồn tại trong `window.LESSONS` (cascade từ `lessons-banking.js` nạp không được); `build-light-index.js` crash khi nạp nhóm lessons ⇒ `index-light.js` báo "đã cũ" (thiếu `sd-136`, `sd-137`).
- Cần chủ sở hữu `lessons-banking.js` sửa file đó, sau đó chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js` lại.

`node scripts/check-owned.js tasks/T4086R-review.md` → `check-owned: OK (js/data/sd-problems.js)`.
