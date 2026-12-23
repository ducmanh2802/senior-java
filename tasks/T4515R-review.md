# T4515R — Fact-check nội dung mới của T4515

Status: DONE
Agent: opencode
Owns: `js/data/q-patterns.js`

## Notes

- patterns-012: sửa sai lý do — Spring Boot mặc định dùng JDK proxy khi bean implements interface, không phải CGLIB; CGLIB chỉ khi bật spring.aop.proxy-target-class=true hoặc bean không có interface (đã sửa câu "Một điểm dễ sai..." trong Trả lời mẫu).
- Các bổ sung khác của T4515 (Facade, CoR vs pipeline, Singleton, Strategy) đã kiểm tra: đúng kỹ thuật, không sửa thêm. Đã giữ nguyên "filter mã hóa CORS" → "filter CORS" của T4515 (CORS không phải mã hóa).
- Chạy node scripts/build-light-index.js rồi node scripts/validate.js → OK — không có lỗi. check-owned: OK.

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4515 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.
