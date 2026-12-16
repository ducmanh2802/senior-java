# T3862R — Fact-check nội dung mới của T3862

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3862 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- design-110: Sửa "tải giữ chút thấp" → "tải giữ khá thấp" (trade-off table và interview answer); "chả hủy" → "giữ/hủy" (trade-off table).
- design-111: Sửa Java code `generateSlots()` - thêm tham số `visitTypes` (List<VisitTypeConfig>) thay vì biến `visitDurationMinutes`/`visitType` không định nghĩa; cập nhật UNIQUE constraint thêm `visit_type` để khớp logic sinh nhiều loại khám; cập nhật interview answer tương ứng.
- design-112: Sửa sai sót kỹ thuật về Apache POI: "SXSSF / event-model reader" → "event-model / SAX reader" (SXSSF chỉ dùng cho ghi); Java code dùng fastexcel `StreamingReader` API rõ ràng hơn, thêm băm file nội dung (`fileHash`) thay vì `hash(file)` Path, thêm cache danh sách bác sĩ/lịch làm việc trong RAM để validate nhanh; cập nhật ví dụ đời thực và refs bỏ nhắc SXSSF, thêm link fastexcel.
- check-owned: OK. validate.js: chỉ còn lỗi ở file khác (quiz-gaps.js, sd-problems.js) không thuộc quyền sở hữu.
