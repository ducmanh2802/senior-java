# T3653R — Fact-check nội dung mới của T3653

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3653 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

core-072 (String pool/intern): T3653 đã sửa đúng lỗi "string table không thể GC" (entries có thể bị GC từ Java 7). Sửa thêm lỗi kỹ thuật còn sót: -XX:StringTableSize chỉ đặt số bucket ban đầu, KHÔNG phải ràng buộc/giới hạn kích thước và không ngăn OOM → đã bỏ chữ "ràng buộc"/"giới hạn qua"/"nếu không đặt -XX:StringTableSize" ở 4 chỗ (tóm tắt, ví dụ thực sự, trả lời mẫu, senior tip). validate.js → OK, check-owned → OK.
