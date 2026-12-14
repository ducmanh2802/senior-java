# T3596R — Fact-check nội dung mới của T3596

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3596 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- scenario-243 (js/data/q-scenario.js:16513): xóa từ "gravel" (từ vô nghĩa lẫn vào) trước "Nashorn" → "Nashorn (máy JavaScript nhúng) bị gỡ ở JDK 15". Nội dung kỹ thuật còn lại đã kiểm tra lại: JAXB bỏ JDK 11, Nashorn bỏ JDK 15, strong encapsulation/setAccessible, Boot 2.7 cầu nối JDK 17, jakarta tên package (javax.crypto/net.ssl giữ nguyên), Hibernate 6 đặt tên cột, Spring Security 6 authorizeHttpRequests — đều đúng; các refs đã check-links OK (0 hỏng). validate.js OK, check-owned OK.