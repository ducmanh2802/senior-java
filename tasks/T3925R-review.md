# T3925R — Fact-check nội dung mới của T3925

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3925 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review diff T3925 trên js/data/q-java.js (5 nhóm sửa): modCount/CME (happens-before, thao tác không tăng modCount, không bắt CME để retry), bảng ArrayList/LinkedList (số liệu gắn nhãn minh hoạ), trả lời mẫu ArrayList/LinkedList ({{code}}, JMH @Fork/Blackhole/-prof gc), hàng ArrayDeque (ném NPE cho null — đúng), chọn cấu trúc dữ liệu ({{code}}, không cấp phát node). Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không có backtick/`${`, không chữ nước ngoài lạ. Không chỉnh văn phong/độ dài (theo lệnh task), không sửa nội dung đã có ở HEAD. validate.js → OK, check-owned: OK.
