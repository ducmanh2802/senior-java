# T4006R — Fact-check nội dung mới của T4006

Status: DONE
Agent: opencode
Owns: `js/data/lessons-modern.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4006 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lessons-modern.js (T4006 mới thêm lesson-modern-026 sealed/record/pattern matching Java 21, lesson-modern-027 groupingBy/partitioningBy/teeing): KHÔNG có lỗi kiến thức. Đã kiểm tra: sealed permits + record final thoả subtype rule; switch pattern matching + guard `when` + exhaustive + case null (Java 21); Collectors.teeing/partitioningBy/groupingBy mặc định toList, partitioningBy đủ hai key; không backtick/`${` trong template literal, ~~~ cân bằng, node --check OK. Không sửa gì (không sai kiến thức, không chỉnh văn phong).
- node scripts/test-lessons.js lesson-modern-026: pass 6/6 + 3/3; lesson-modern-027: pass 3/3 + 3/3 (chạy lại 3 lần qua check-owned, đều OK).
- node scripts/check-owned.js tasks/T4006R-review.md → OK (js/data/lessons-modern.js).
- Chưa fix được validate.js toàn bộ OK do FILE KHÔNG THUỘC T4006R (luật 3 AGENTS.md, không động):
  + quiz-spring.js (T4006 thêm +271 dòng, không có ở HEAD): lỗi cú pháp 'Unexpected token "}"' ~dòng 17496 và ký tự lạ "故ại" ~dòng 17413 → build-light-index.js bị crash nạp nguồn, index-light.js giữ trạng thái cũ (validate báo 'đã cũ').
  + Devoir: integrator xử lý quiz-spring.js, rồi chạy node scripts/build-light-index.js && node scripts/validate.js tới khi OK.
