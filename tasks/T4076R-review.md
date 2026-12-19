# T4076R — Fact-check nội dung mới của T4076

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4076 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review 3 câu mới của T4076 (`core-138`, `core-139`, `core-140`) trong `js/data/q-java.js`. Chỉ sửa phần nội dung mới, không đụng nội dung HEAD, không thêm/xoá mục. `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4076R-review.md` → OK. Không phải bài học nên không chạy `test-lessons.js`. Không git commit.

- core-138:
  - Tóm tắt: String Deduplication không còn nói "tự động ... không cần sửa code" mà ghi rõ phải bật `-XX:+UseStringDeduplication`.
  - StringTable: sửa mâu thuẫn "native ... trên heap" — bảng băm nằm trong native memory, String object nằm trên heap từ Java 7 và có thể bị GC; bỏ hai claim version "từ Java 11" cho mặc định 65536/auto-resize (không chắc, không nên khẳng định).
  - Pitfall: thay "không phải thu gom rác tự động" (dễ gây hiểu sai) bằng "không phải cơ chế lưu trữ dài hạn".
- core-139:
  - Checked exception: bỏ "dùng cho lỗi có thể phục hồi" (không phải định nghĩa) → "lỗi do hoàn cảnh ngoài mà caller cần biết và phải quyết định" (cả bullet và bảng).
  - Sửa chữ lẫn "không bắt buolver" → "không bắt rỗng".
  - Pitfall CompletableFuture: không còn khẳng định "request luôn thành công/dữ liệu sai"; ghi đúng lỗi nằm trong future nếu không ai quan sát.
- core-140:
  - Sửa "phá tipo an toàn" (từ Tây Ban Nha/Ý lẫn vào) → "phá an toàn kiểu" (2 chỗ).
  - Tóm tắt và trả lời mẫu: làm rõ `List<? extends Event>` dùng cho tham số/nguồn đọc, còn kiểu trả về phải cụ thể — bớt mâu thuẫn với "không trả wildcard".
  - Code example: thêm field `history` bị thiếu khi `getHistory()` trả về; sửa `publish` để duyệt lớp cha (trước đây chỉ lookup đúng class, nên handler đăng ký `Notification` không bao giờ nhận `EmailNotification` — mâu thuẫn với mô tả và ghi chú sau code); thêm `history.add(event)`.

Giữ nguyên văn phong/độ dài theo yêu cầu; có một đoạn trả lời core-140 thiếu dấu nhưng không phải lỗi kỹ thuật nên không sửa.
