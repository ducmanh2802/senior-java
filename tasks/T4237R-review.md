# T4237R — Fact-check nội dung mới của T4237

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đã review toàn bộ diff mới của T4237 trong `js/data/q-java.js` (các câu `modern`: SequencedCollection/SequencedMap, Java 25, record DTO/PATCH, sealed payment result, audit log, Kafka poison pill, hàng đợi email). Không sửa nội dung đã có ở HEAD, không thêm/xoá mục.

Kết quả fact-check các dòng mới:
- modern-089/091: Java 25 KHÔNG phải LTS (GA 16/9/2025) — T4237 đã xóa nhãn LTS, đúng; JEP 485 final JDK 24, JEP 506/513/511 final JDK 25 đã kiểm tra với openjdk.org, đúng.
- Pitfall Jackson record: mặc định KHÔNG ném MissingPropertyException (FAIL_ON_MISSING_CREATOR_PROPERTIES default false), thiếu prop → null/0, validation mới bắt được — đúng.
- OrderRequest compact constructor: `items = List.copyOf(items)` đúng (`this.items = ...` bị javac 17 từ chối: "cannot assign a value to final variable").
- Tên API SequencedMap/SequencedCollection (firstEntry/lastEntry/pollFirstEntry/reversed/sequencedKeySet/Values/EntrySet, getFirst/getLast ném NoSuchElementException khi rỗng) — đúng.
- Markup: không có backtick, `${`, bảng hay `~~~` bị hỏng; không có chữ nước ngoài lẫn vào đáp án.

Không còn lỗi kỹ thuật cần sửa; không cần chỉnh lại q-java.js thêm.

## Nghiệm thu
node scripts/validate.js → OK (cảnh báo về path.js/assess/related-index/search-index là do dữ liệu bài học của các agent khác, không liên quan file này).
node scripts/check-owned.js tasks/T4237R-review.md → OK (chỉ js/data/q-java.js).
node scripts/build-light-index.js đã chạy (sinh lại index-light.js, generated artifact, không tay chỉnh nội dung).

## Notes
Không có lỗi kiến thức trong nội dung mới của T4237; tất cả sửa lỗi (Java 25 không LTS, Jackson default, compact constructor) đã chính xác trong diff. Notes: q-java.js — reviewed OK, không cần sửa thêm.
