# T4106R — Fact-check nội dung mới của T4106

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4106 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed 4 hunk trong `git diff HEAD -- js/data/q-java.js` (nội dung mới của T4106):
1. Xóa `CopyOnWriteArrayList` khỏi danh sách "Không implement" (SequencedCollection): ĐÚNG — CopyOnWriteArrayList implements List extends SequencedCollection từ Java 21, giữ thứ tự chèn. Bản gốc sai.
2. Thêm câu kiểm tra `isEmpty()` trước `getFirst()/getLast()` tránh `NoSuchElementException`: ĐÚNG.
3. Thêm câu HashMap/HashSet không implement giao diện sequenced vì không có thứ tự: ĐÚNG.
4-6. Thêm câu ý kiến cá nhân (destructure sâu, flatMap JPA lazy/N+1, stream dữ liệu nhỏ): không sai kiến thức.

Không có lỗi markup (không backtick, không `${`), không chữ nước ngoài lẫn ngoài `{{...}}`.
Không có lỗi kiến thức nào cần sửa → "không có lỗi".
node --check js/data/q-java.js: OK. node scripts/check-owned.js: OK.
node scripts/validate.js: có lỗi pre-existing trong `lessons-design.js` (ký tự "팀") — file của agent khác, không sở hữu, không sửa theo luật 3 AGENTS.md. File q-java.js không bị báo lỗi.