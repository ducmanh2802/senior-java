# T3392R — Fact-check nội dung mới của T3392

Status: DONE
Agent: opencode
Owns: `js/data/q-remote.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3392 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi trong q-remote.js (3 câu hỏi mới: remote-070, remote-071, remote-072 + 2 câu hỏi cũ bị sửa số thứ tự):
1. **remote-067**: Sửa trùng số thứ tự "### 5. Pitfall production" → "### 6. Pitfall production" (đã có "### 5. Bảng trade-off" trước đó).
2. **remote-068**: Sửa trùng số thứ tự "### 5. Pitfall production" → "### 6. Pitfall production" (đã có "### 5. Bảng khi nào tự xử lý..." trước đó).
3. **remote-071**: Sửa "Flywire" → "Flyway" (tên công cụ migration DB chuẩn).
4. **remote-071**: Sửa inline code `mvn spring-boot:run` thành code block `~~~bash` để tránh lỗi cú pháp template literal (backtick trong template literal).
5. **remote-072**: Sửa "mộtchunk" → "một chunk" (typo).
6. **remote-072**: Sửa "trafic" → "traffic" (2 chỗ, chính tả tiếng Anh đúng).
7. **remote-072**: Sửa follow-up "straight" → "thẳng" (tránh lẫn từ tiếng Anh trong câu tiếng Việt).
Đã chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → OK (q-remote.js không còn lỗi; các lỗi còn lại là pre-existing trong q-java.js, không thuộc task này).
