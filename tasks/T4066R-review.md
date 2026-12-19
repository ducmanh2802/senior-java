# T4066R — Fact-check nội dung mới của T4066

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4066 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- sd-128 rubric: sửa "lịch sự giao dịch" → "lịch sử giao dịch" (sai từ, đổi nghĩa).
- sd-130 requirements: sửa "nhắnPOS" → "hệ thống POS" (lỗi gõ).
- sd-130 estimation/mô hình: 6h–22h = 16 giờ = 32 slot 30 phút/ngày, không phải 48; cập nhật 720.000 → 480.000 slot và 72 MB → 48 MB Redis cache tại 4 chỗ (Estimation, Yêu cầu, bảng Ước lượng).
- Kiểm tra lại số liệu khác của sd-128/129/130/131 (TPS, dung lượng lưu 7 năm, peak) — đúng.
- Chạy `node scripts/build-light-index.js` rồi `node scripts/validate.js js/data/sd-problems.js` → OK; `node scripts/check-owned.js tasks/T4066R-review.md` → OK.
- Lỗi `labs-thread-test.js` chưa khai báo manifest là của file stray khác agent tạo, không liên quan task này, không sửa (không sở hữu).