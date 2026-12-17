# T3929R — Fact-check nội dung mới của T3929

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3929 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
File sở hữu: `js/data/q-scenario.js`. Nội dung mới review: scenario-255 … scenario-260 (6 mục mới, append sau scenario-254). Không thêm/xoá mục, không sửa nội dung HEAD.

Lỗi kỹ thuật đã sửa (mỗi id một lỗi):
- scenario-255: `pg_stat_activity` không hiện câu lệnh đã kết thúc → đổi thành `pg_stat_statements` (nếu bật) hoặc audit log. `UPDATE` trong PostgreSQL không khoá toàn bảng → "chỉ khoá bảng" → "chỉ khoá các dòng đang cập nhật".
- scenario-256: `jcmd JFR.start` không nhận flag `maxsize=100M` → bỏ `maxsize`. Pattern mẫu trước/sau không nhất quán với ví dụ đời thực, và Java không có possessive quantifier → đổi pattern trước thành `^([A-Z0-9]+[-]?)+$` (khớp ví dụ), bỏ lời khẳng định "trường sở hữu".
- scenario-259: tính toán sai 10 lần: 500 req/s × 8 KB × 2 = 8 MB/giây (không phải 80 MB/giây).
- scenario-260: `ConcurrentKafkaListenerContainerFactory` không có `setRecordInterceptor` → dùng `factory.getContainerProperties().setRecordInterceptor(...)`.

Không lỗi markup (không backtick, không `${`) trong 6 đáp án mới; không thêm/xoá mục; ngôn ngữ vẫn là Vietnamese prose + thuật ngữ Anh.

validate.js: file tôi sở hữu không sinh lỗi mới (không lỗi nào nhắc scenario-255…260 hay q-scenario.js). LỖI còn lại là tất cả do file KHÔNG sở hữu: quiz-spring.js (ký tự lạ "逆に", cú pháp), lessons-banking.js (ký tự lạ "考虑", cú pháp → path.js thiếu lesson-banking-001…044), và index-light.js cũ (do thêm 6 câu hỏi mới). `build-light-index.js` không chạy được vì lessons-banking.js (sở hữu agent khác) lỗi cú pháp dòng 12845 làm hỏng vm loader. Quy tắc 3/4 AGENTS.md: không sửa file khác, không git restore — cần integrator sửa lessons-banking.js rồi sinh lại index-light.js.
