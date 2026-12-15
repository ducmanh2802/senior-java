# T3786R — Fact-check nội dung mới của T3786

Status: DONE
Agent: opencode
Owns: `js/data/lessons-banking.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3786 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check toàn bộ nội dung MỚI của T3786 trong `js/data/lessons-banking.js` (lesson-banking-045, lesson-banking-046). Không sửa nội dung ở HEAD, không thêm/xoá mục.
- lesson-banking-045 — sửa 3 lỗi kiến thức:
  1. Mục "Ví dụ đời thực": số cache/rebuild bị đảo chiều so với diễn giải. Bài viết cache 12.450.000đ > rebuild 11.950.000đ nhưng lại nói lệnh nạp tiền đã ghi nhật ký mà cache chết giữa chừng nên "cache thiếu 500.000đ" — nạp tiền ghi Có vào nhật ký thì cache chưa áp phải THẤP hơn rebuild. Đã đổi thành cache 11.950.000đ, rebuild 12.450.000đ để khớp diễn giải (cache thiếu đúng 500.000đ).
  2. Mục giải thích gộp delta: bỏ cụm bịa "formatter kế toán luôn tính theo cụm giao dịch" (formatter không phải chủ thể kế toán nào), thay bằng nguyên tắc đúng: trạng thái sổ chỉ đổi ở cấp giao dịch nguyên tử, không có trạng thái tạm thời giữa các dòng.
  3. `explain` của bài tập: bỏ khẳng định sai "dòng 0 đồng ... phá phép cân bằng đối tác" — dòng 0đ cộng 0 vào cả hai phía, không phá cân bằng; chỉ giữ đúng là làm nhật ký phình vô ích.
- lesson-banking-046 — không có lỗi kiến thức: đã kiểm tra tách gross/net (100.000 = 98.900 + 1.100, phí 1,1%), phép cộng dồn chênh phí có dấu, thứ tự ưu tiên amount mismatch trước fee mismatch, số học tolerance (1.500đ × 500.000 lệnh = 750 triệu/ngày) và toàn bộ test/explain/check — đều đúng, không sửa gì.
- Đã đối chiếu các API Java dùng trong starter/reference/tests (List.of, String.isBlank, Map.merge, Long::sum...) — đều có thật ở Java 17, không có API/flag bịa; không có ký tự Trung/Nhật/Hàn lẫn vào; related ids (banking-001/003/005/024) đều tồn tại.
- Nghiệm thu: `node scripts/validate.js` → OK (chỉ còn warning có từ trước ở q-frontend/path.js/related-index/search-index, ngoài phạm vi file sở hữu); `node scripts/test-lessons.js lesson-banking-045` → RESULT 8/8, `lesson-banking-046` → RESULT 5/5; `node scripts/check-owned.js tasks/T3786R-review.md` → check-owned: OK. Không chạy build-light-index/related-index vì đó là file integrator sở hữu, để integrator rebuild khi tích hợp.
