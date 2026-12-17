# T3919R — Fact-check nội dung mới của T3919

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3919 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed nội dung mới của T3919 = `git diff HEAD -- js/data/q-system-design.js` (2 hunk, 4 dòng):

- architecture-005 (DDD, câu sàn chứng khoán) — "Trả lời mẫu": bổ sung "Một transaction chỉ sửa một aggregate; giữa các aggregate chỉ tham chiếu bằng id và nhất quán cuối cùng qua event. DDD có chi phí cao, chỉ đầu tư khi nghiệp vụ phức tạp và thay đổi liên tục." + đổi "tách side-effect" thành "tách side-effect khỏi aggregate". **Đúng kỹ thuật** (ranh giới aggregate, ref bằng ID, eventual consistency qua event, chi phí DDD). Không lỗi.
- architecture-012 (Spring AOP) — sửa `spring.aop.proxy-target-class` mặc định từ `true` thành `false`. **Đúng**: Spring Boot mặc định là `false` (JDK proxy khi bean có interface; `true` ép CGLIB). Sửa lỗi mặc định sai ở HEAD. Không lỗi còn lại.

Không có lỗi kiến thức, markup, hay chữ nước ngoài lẫn vào trong nội dung mới. Không chỉnh văn phong/dộ dài/bố cục, không thêm/xoá mục.
node scripts/validate.js → OK.
node scripts/check-owned.js tasks/T3919R-review.md → check-owned: OK (js/data/q-system-design.js).
