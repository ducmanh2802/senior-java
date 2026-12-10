# T3417R — Fact-check nội dung mới của T3417

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3417 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lỗi trong lessons-collections.js (2 bài học mới: lesson-collections-021, lesson-collections-022):

1. **lesson-collections-021 exercise 1 (FeeTier)**: Test code compile error do biến `thrown` không effectively final khi dùng trong lambda. Sửa bằng cách dùng mảng `boolean[] thrown = {false};` để capture trong lambda.

2. **lesson-collections-021 exercise 2 (FreeSlot)**: Reference implementation logic sai. Cursor nên bắt đầu tại `bookings.firstKey()` (start của cuộc họp đầu tiên) thay vì luôn là 8, để khớp với test case kỳ vọng (gap trước cuộc họp đầu tiên không được coi là khung trống). Giữ cursor=8 chỉ khi map rỗng.

Sau sửa: `node scripts/test-lessons.js` pass cho 2 bài học mới (tổng 600/601 exercises OK, 1 fail là lesson-jvm-037 có sẵn từ trước, không thuộc phạm vi). `node scripts/validate.js` → OK.
