# T3725R — Fact-check nội dung mới của T3725

Status: DONE
Agent: opencode
Owns: `js/data/q-frontend.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3725 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- frontend-047: không có lỗi (kiến thức đúng, markup sạch, không có chữ nước ngoài).
- frontend-048: sửa "Measure performance." → "Đo lường hiệu năng." (chữ nước ngoài lẫn vào đáp án).
- frontend-049: sửa "Client UX, server authoritative." → "Client đảm nhận trải nghiệm người dùng, server quyết định thẩm quyền." và "Server là contract." → "Server là nguồn sự thật (contract)." (chữ nước ngoài lẫn vào đáp án).
- validate.js: không có lỗi thuộc js/data/q-frontend.js (chỉ cảnh báo đáp án ngắn 110/80/130 ký tự — giữ nguyên theo quy tắc review: không chỉnh độ dài, bố cục, không thêm nội dung). Lỗi quiz-java.js (qz-kotlin-084/085/088) nằm ngoài file sở hữu, không đụng tới.
- Đã chạy node scripts/build-light-index.js (sinh lại js/data/index-light.js) rồi node scripts/validate.js.