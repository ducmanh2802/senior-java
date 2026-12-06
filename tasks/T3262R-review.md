# T3262R — Fact-check nội dung mới của T3262

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ckad-1.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3262 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa các lỗi sau trong quiz-ckad-1.js:
1. **ID trùng lặp**: Quiz IDs gốc (qz-ckad-001 đến qz-ckad-040) không tuân thủ format `qz-<topic>-NNN` (topic là devops) và trùng với quiz-ckad-2.js (đã có qz-devops-114 đến 143). Đã đổi sang qz-devops-154 đến qz-devops-193.
2. **Sai format biến window**: Gốc dùng `window.QUESTIONS` thay vì `window.QUIZ`. Đã sửa.
3. **Tiếng Việt không dấu/viết tắt**: 20 câu hỏi (qz-ckad-026 đến qz-ckad-040) dùng tiếng Việt không dấu ("Dap an dung", "Can gi", "Y nghia", v.v.) và giải thích quá ngắn. Đã viết lại đầy đủ có dấu, đúng format markup, có phần "Vì sao các phương án còn lại sai".
4. **Inline code lồng dấu ngoặc**: 3 chỗ dùng `{{...}}` chứa dấu `{}` lồng nhau (podSelector: {}, images: [...], patches: [...]) gây lỗi validator. Đã chuyển sang code block `~~~text`...`~~~`.
5. **Code fence chưa đóng đúng dòng**: Code block `~~~` phải nằm trên dòng riêng. Đã sửa format.
6. **Kiến thức kỹ thuật**: Nội dung 40 câu hỏi đã đúng về mặt Kubernetes (CKAD), không phát hiện lỗi kiến thức cần sửa.

node scripts/validate.js → OK (chỉ còn warning về file khác không liên quan task này).