# T3427R — Fact-check nội dung mới của T3427

Status: TODO
Agent: opencode
Owns: `js/data/quiz-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3427 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review nội dung mới T3427 trong js/data/quiz-java.js (qz-kotlin-071 → qz-kotlin-080): không có lỗi kỹ thuật cần sửa.
- qz-kotlin-071: requireNotNull ném IllegalArgumentException (khác !! ném NPE), smart-cast String? → String sau khi kiểm tra — đúng.
- qz-kotlin-072: data class == dùng equals (sao chép bằng nhau → true), === định danh tham chiếu (đối tượng khác → false) — đúng.
- qz-kotlin-073: extension function.dispatch theo kiểu khai báo biến tại biên dịch, không đa hình theo đối tượng thực — đúng.
- qz-kotlin-074: let lồng, it thuộc lambda trong cùng; tên tham số ngoài vẫn truy cập được; "An Nguyen" 9 ký tự → 18 — đúng.
- qz-kotlin-075: when câu lệnh không bắt buộc bao phủ (bỏ qua Loi), when biểu thức với sealed class phải exhaustive — đúng.
- qz-kotlin-076: delay treo coroutine không chặn thread (8 tác vụ ~1s), Thread.sleep chặn 4 luồng Default (~2s) — đúng.
- qz-kotlin-077: hủy hợp tác, cancel() chỉ đặt cờ; ensureActive()/điểm suspend kiểm tra cờ — đúng.
- qz-kotlin-078: @JvmStatic trên object sinh method tĩnh delegating, Java gọi BoNhoDem.tang() — đúng.
- qz-kotlin-079: @JvmOverloads sinh overload constructor bỏ tham số mặc định từ cuối, Java gọi 3 dạng — đúng.
- qz-kotlin-080: data class var vẫn tham gia hashCode/equals, đổi id chuyển bucket → contains thường false; cách an toàn remove trước khi sửa hoặc dùng val — đúng.

Không chỉnh văn phong, độ dài, bố cục; không thêm/xoá mục; không sửa nội dung đã có ở HEAD. node --check js/data/quiz-java.js OK; node scripts/validate.js quiz-java.js không báo lỗi cho file này.

Lưu ý: node scripts/build-light-index.js không thể chạy do lỗi cú pháp đã có sẵn trong working tree của js/data/lessons-banking.js:10973 (file thuộc agent khác, không nằm trong quyền sở hữu task này, chưa sửa) → index-light.js chưa sinh lại. Điều này không do thay đổi của task T3427R.

Status: DONE
