# T4176R — Fact-check nội dung mới của T4176

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4176 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- validate.js (scoped q-java.js): OK — không có lỗi. check-owned: OK (js/data/q-java.js).
- full validate.js còn lỗi ở lessons-jvm.js (không sở hữu, do agent khác sửa trong worktree, không được đụng theo điều 3 của AGENTS.md).
- Lỗi kỹ thuật đã sửa trong nội dung mới của T4176 (js/data/q-java.js):
  * core-141 (String.intern): bỏ 주장 sai "từ JDK 11 bảng tự grow/rehash"; StringTable có bucket cố định do -XX:StringTableSize, không tự grow, không rehash (đã xác minh default JDK 17 = 65536).
  * Dòng thêm vào câu switch pattern (sau đáp án mẫu): bỏ trường hợp "trừ khi có case null" — case null là preview feature, không có trong Java 17/21 tiêu chuẩn (javac từ chối mặc định), selector null luôn ném NullPointerException; nên chặn null ở biên.
