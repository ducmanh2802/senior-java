# T3597R — Fact-check nội dung mới của T3597

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3597 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check english-307..314 trong `js/data/q-english.js`. Đã sửa:

- english-307: "đừng cảm thấy hênio" (từ lạ không phải tiếng Việt) → "tự ti" (Senior tip).
- english-308: "responsabilidad" (tiếng Tây Ban Nha lẫn vào) → "trách nhiệm".
- english-309: "{{@Sql}} hoặc đếm qua {{DataSource}}" sai công dụng — @Sql chỉ chạy script SQL trước/sau test, không đếm số truy vấn → "Hibernate {{Statistics}}".
- english-311: "biόng" (chứa ký tự Hy Lạp ό) và "biống" (từ vô nghĩa, 3 chỗ) → "bi quan" cho cả 6 chỗ (khớp thuật ngữ pessimistic ở HEAD).
- english-312: "xuống không thì sau sáu tháng" (cụm vô nghĩa) → "xuống 0 trong sáu tháng".
- english-310, english-313, english-314: không có lỗi kỹ thuật/markup, giữ nguyên. Các mục còn lại đã đối chiếu: optimistic/pessimistic locking, N+1 + JOIN FETCH/@EntityGraph FETCH, idempotency + checkpoint của batch job, mTLS/cert + revocation, định nghĩa consistency — đều đúng, không sửa văn phong.

Nghiệm thu: `node --check js/data/q-english.js` OK; `node scripts/validate.js q-english.js` → OK; `node scripts/check-owned.js tasks/T3597R-review.md` → check-owned: OK. Chạy `node scripts/validate.js` toàn bộ chỉ còn 1 lỗi ngoài phạm vi sở hữu: `js/data/labs-incident.clean.js` là file untracked không khai báo trong data-manifest.js (có từ trước, không thuộc task này) — đề xuất integrator xoá/di chuyển file lạ đó rồi validate toàn bộ sẽ OK; theo luật 3/5 không tự sửa file không sở hữu.
