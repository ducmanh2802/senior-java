# T4032R — Fact-check nội dung mới của T4032

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4032 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới của T4032. 5 chỉnh sửa đã review (jvm-121, jvm-122, jvm-123) đều đúng kỹ thuật và không cần sửa:
- ZGC Generational mặc định từ JDK 23 khi dùng ZGC (đúng).
- Loại bỏ tham số `profile` không hợp lệ của `JFR.start` (đúng).
- Tab JMC "Mem" → "Memory" (đúng).
- Khẳng định "không có lệnh jcmd nào ép giải phóng buffer direct ngay" (đúng).
- Nhãn "Output mẫu" trước dump NMT (chỉ minh họa, không sai kiến thức).

check-owned: OK. validate.js báo 1 lỗi về `labs-thread-test.js` (file không theo dõi, chưa khai báo trong data-manifest.js) — không thuộc file sở hữu của task này, không do T4032 gây ra, để nguyên theo quy tắc quyền sở hữu (rule 3/5 AGENTS.md).