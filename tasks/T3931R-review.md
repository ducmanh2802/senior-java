# T3931R — Fact-check nội dung mới của T3931

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3931 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- lesson-banking-047 (ReversingLedger): ví dụ Bước 2 ghi T2 (Nợ CA/hung 10 triệu) khi CA/hung còn 0, vi phạm quy tắc post của bài ("tài khoản khách CA/ không bị âm trước khi ghi" ⇒ IllegalStateException), nhưng đoạn kết khẳng định "Đúng nghiệp vụ". Đã bổ sung tiền đề: CA/hung đã được nạp 10 triệu qua bút toán mở dư trước Bước 2, đồng thời cập nhật số dòng sổ (4 dòng: mở dư Hung, T1, REV-T1, T2). Code/starter/tests/explain/check không sai, không chạm.
- lesson-banking-048 (NostroVostroReconciler): quy tắc phân loại, ví dụ số liệu (tổng chênh lệch 510.000), mã tham chiếu và reference/code khớp nhau, không lỗi kỹ thuật.
- node scripts/test-lessons.js: lesson-banking-047 (21/21), lesson-banking-048 (9/9) pass từ nguồn (bỏ qua cache).
- node scripts/build-light-index.js + node scripts/validate.js → OK — không có lỗi. node scripts/check-owned.js → OK.
