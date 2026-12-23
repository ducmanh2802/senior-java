# T4316R — Fact-check nội dung mới của T4316

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4316 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- banking-161: không có lỗi. Diff duy nhất của T4316 là đổi heading `### Sự cố mẫu kể bằng số liệu (...)` thành `### Ví dụ đời thực`; đã kiểm heading đúng, phần sau là sự cố thật có số liệu (p95 320 ms → 4,8 s, pool 50/50, TRUNCATE giữ ACCESS EXCLUSIVE, p95 < 500 ms sau 2 phút) và cú pháp `~~~flow` hợp lệ.
- banking-162: không có lỗi (đối soát EOD ba bên, staging/run-id, break có tuổi, suspense, maker-checker; `~~~flow` hợp lệ).
- banking-163: không có lỗi (ba tầng lãi, actual/365, ân hạn, trả một phần cắt đoạn; phép tính 50.000.000 × 13,5% × 9/365 = 166.438 và 3.750.000 × 9% × 9/365 = 8.322 đúng).
- banking-164: không có lỗi (T+2 đếm ngày làm việc chung hai trung tâm, cut-off, múi giờ; ví dụ thứ Sáu → thứ Ba = 1, thứ Tư = 2 đúng; 500.000 × 26.200 = 13,1 tỷ đúng).
- banking-165: không có lỗi (fixed-width 256, copybook, không cắt tiền/tài khoản, đơn vị tiền nhỏ nhất, ngân sách timeout 0,3+0,2+3,5+2 = 6 giây, đối soát ba bên; `~~~seq` khai báo đủ actor).
- banking-166: không có lỗi (chuẩn hoá/bỏ dấu, fuzzy, blocking/index, ba làn 60/84/85 là ví dụ, delta rescreening, maker-checker, log bất biến; code edit distance đúng).
- banking-167: không có lỗi (clearing vs settlement, tài khoản trung gian, suspense, tổng kiểm soát, khoá duy nhất theo chu kỳ+đối tác, idempotency; 217 = 201 + 16 và 201 tự khớp trong 4 giờ khớp narrative).
- banking-168: không có lỗi (64 lô × 750.000 dòng = 48 triệu, 375.000 cặp/lô, 8 luồng, 8.600 lệch ≈ 0,018% của 48 triệu, đảo bút toán ở kỳ mở, bảng bóng; code CRC32/bucket đúng).
- banking-169: không có lỗi (đảo một phần 90 triệu cho gốc 100 triệu, cộng dồn không vượt gốc, khoá dòng gốc, không đảo bút toán đảo, tài khoản nhận âm 40 - 90 = -50 triệu, thu hồi 47 + 3 = 50 triệu).
- banking-170: không có lỗi (khóa cụm, không subset-sum, khớp dòng con để bắt bù trừ, dung sai tuyệt đối cho làm tròn phí, 4,18 tỷ + 20 triệu = 4,2 tỷ và 12.000 ≤ 50.000 dung sai đúng).

Kết luận: không có lỗi kỹ thuật/markup/chữ nước ngoài trong nội dung mới của T4316; không sửa thêm file nào. `node scripts/validate.js` → OK; `node --check js/data/q-banking.js` OK; `node scripts/check-owned.js tasks/T4316R-review.md` → OK.
