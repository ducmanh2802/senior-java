# T3947R — Fact-check nội dung mới của T3947

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3947 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 2 lỗi kỹ thuật trong 3 câu hỏi mới (modern-101, modern-102, modern-103):

1. **modern-101 (Record DTO)**: Sửa phiên bản Spring Boot hỗ trợ validation trên record component từ **3.2+** → **3.1+** (Spring Framework 6.1+). Validation trên record component được thêm từ Spring Framework 6.1 / Spring Boot 3.1, không phải 3.2. Đã sửa ở 3 chỗ: tóm tắt, section Validation, pitfall, và trả lời mẫu phỏng vấn.

2. **modern-103 (SequencedCollection)**: Sửa thông tin sai về `LinkedHashSet` không cho null. Thực tế `LinkedHashSet`extends `HashSet` và **cho phép một null element** (giống HashSet). Đã sửa bullet pitfall từ "`LinkedHashSet không cho null: khác HashSet cho 1 null. Thêm null → NullPointerException`" thành "`LinkedHashSet cho phép một null (giống HashSet). Thêm null thứ hai không có tác dụng (duplicate), không ném exception`".

Câu hỏi modern-102 (Sealed interface PaymentResult) không có lỗi kỹ thuật.