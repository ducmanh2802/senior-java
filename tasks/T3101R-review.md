# T3101R — Fact-check nội dung mới của T3101

Status: DONE
Agent: opencode
Owns: `js/data/q-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3101 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 câu mới của T3101 (banking-134..137). Sửa 3 lỗi:

- banking-135: "equipe" (chữ nước ngoài lẫn vào) -> "team".
- banking-136: số liệu ví dụ không nhất quán. 5.000 yêu cầu cùng đọc used=60M không khóa thì cả 5.000 cùng vượt hạn mức (không phải "3 yêu cầu / tổng 120 triệu"); sau khi khóa chỉ 2 được phép nên 4.998 còn lại bị từ chối (không phải "3 yêu cầu"). Đã sửa cho khớp.
- banking-137: bảng trial balance ghi balance trái dấu so với công thức "số dư (credit - debit)" đã nêu. Đã sửa dấu: 1001 = -50.000.000, 1002 = 50.000.000 (tổng debit = tổng credit = 700M vẫn cân bằng).

banking-134 (đối soát EOD/NAPAS, FULL OUTER JOIN theo transaction_id, phân loại break, maker-checker, audit append-only) và phần còn lại của 135/136/137 đúng kỹ thuật, không sửa.

`node --check js/data/q-banking.js` -> OK. `node scripts/validate.js`: q-banking.js KHÔNG còn lỗi; validate vẫn báo 2 lỗi thuộc `q-concurrency-jvm.js` (concurrency-109.refs url, concurrency-110.a inline code lồng ngoặc) — file này do task khác sở hữu, không sửa theo luật 3.
