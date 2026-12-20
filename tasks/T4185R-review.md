# T4185R — Fact-check nội dung mới của T4185

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4185 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- lesson-collections-030: sửa số liệu vô căn cứ — "CPU giảm 40%" (bịa số) → "CPU giảm rõ rệt"; đoạn ví dụ booking dùng 32_400_000L/36_000_000L/50_400_000L (09:00/10:00/14:00 ms) sao cho comment "// 60 phút" khớp tính toán (trước đây 9_00L/10_00L cho kết quả 0).
- lesson-collections-031: sửa số liệu vô căn cứ — "tu hon 5 phut xuong duoi 30 giay" và "bo sot hang nghìn don" (bịa số) → mô tả không số ("thoi gian giam ro riet", "bo sot nhieu don").
- Không lỗi markup, không ký tự Trung/Nhật/Hàn, related (`collections-006`, `collections-004`) là id câu hỏi thật trong q-java.js.
- `node scripts/build-light-index.js` → OK; `node scripts/validate.js` → không LỖI trong file sở hữu (các LỖI còn lại trong lessons-jvm.js là của task khác, đã có từ HEAD); `node scripts/test-lessons.js` → exercises collections-030/031 pass (742/751 OK, 1 FAIL pre-existing ở lessons-jvm.js); `node scripts/check-owned.js tasks/T4185R-review.md` → OK. Không commit.