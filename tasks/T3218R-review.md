# T3218R — Fact-check nội dung mới của T3218

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3218 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check nội dung MỚI của T3218 (lesson-modern-003, viết lại toàn bộ về pattern matching Java 21). Nội dung đúng kỹ thuật, chỉ sửa 1 lỗi kiến thức:

- **lesson-modern-003** (mục "2. Guard when", đoạn "Một quy tắc dễ sai"): bản free viết "compiler chỉ tính một kiểu là 'đã phủ' khi có ít nhất một nhánh của kiểu đó không guard *(hoặc chuỗi guard chắc chắn phủ hết)*". Phần trong ngoặc SAI: compiler Java **không** suy luận guard có phủ hết mọi giá trị hay không; một nhánh có guard **không bao giờ** được tính vào exhaustiveness. Đã sửa thành: guard không được tính là "đã phủ"; mỗi kiểu cần ≥1 nhánh **không** guard làm đáy (hoặc default).

Các phần còn lại đã kiểm tra và ĐÚNG, không sửa: record pattern (JEP 440, Java 21), switch pattern (JEP 441), instanceof pattern (Java 16), guard {{when}}, {{case null}} (Java 21), bảng so sánh Java 17 vs 21, ví dụ lồng Standard(Address(...)), số liệu bài tập (std=20.000, stdLate=115.000, exp=50.000, pickup=0) và 3 câu check. Không có lỗi markup, không lẫn chữ nước ngoài, không bịa API. `related: ['core-008','modern-004']` đều tồn tại.

Nghiệm thu:
- `node scripts/test-lessons.js lesson-modern-003` → RESULT 7/7 (reference pass hết, starter biên dịch được và không pass hết).
- `node --check js/data/lessons-modern.js` → OK.
- `node scripts/validate.js` → KHÔNG in "OK" vì worktree đang có lỗi TỪ FILE KHÁC: `js/data/lessons-nextjs.js` (file **untracked** của agent T2764, chứa lesson-frontend-001..006 đặt sai file). Đây KHÔNG phải file tôi sở hữu và không do thay đổi của tôi (file của tôi `lessons-modern.js` không sinh lỗi nào trong validate). Theo luật 3 AGENTS.md, tôi không tự sửa file của agent khác; cần T2764 hoặc integrator xử lý `lessons-nextjs.js`.
