# T3732R — Fact-check nội dung mới của T3732

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3732 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `core-083`: Senior tip nói flag deduplication "chỉ được G1 hỗ trợ", collector khác không bật được bằng flag này — sai. JDK 17 hỗ trợ G1 + Shenandoah; từ JDK 18 thêm Serial, Parallel, ZGC. Đã sửa tip.
- `core-107`: câu trả lời mẫu nói dedup "chỉ áp dụng với G1" — sai như trên. Đã sửa thành G1 + Shenandoah (JDK 17), thêm Serial/Parallel/ZGC từ JDK 18.
- `core-094`: hai chỗ nói `Collections.swap` dùng "cùng một capture cho get/set" / "qua biến `List<?>` nội bộ" — sai: `list.set(i, list.get(j))` trên `List<?>` không biên dịch được (đã kiểm chứng bằng javac JDK 17), và mã nguồn JDK cho thấy `Collections.swap(List<?>)` ép sang biến raw `List` nội bộ. Đã sửa cả bullet capture helper lẫn Senior tip.
- `core-109`: cùng lỗi "qua biến `List<?>` nội bộ" — đã sửa thành biến raw `List`.
- `core-072`: ví dụ đời thực nói string table "phình không giới hạn ... có thể OOM" — mâu thuẫn cơ chế weak-reference (bảng tự resize, mục hết tham chiếu bị GC dọn). Đã sửa thành: bảng phình, va chạm tăng, GC phải quét dọn mục chết, tốn CPU thừa.
- `core-086`, `core-089`: nói StringTable "nằm trên heap" — chính xác là các String đã intern nằm trên heap từ Java 7, còn bảng hash ở native memory và chỉ giữ tham chiếu yếu. Đã sửa wording ở các dòng đã thay đổi.
- Đã kiểm chứng bằng JDK 17 thật (javac/java): pattern `choice` của `core-096` cho output đúng; `NumberFormat.parse("1,5")` ở en-US ra 15 (`core-095`) đúng; `.map(v -> v)` trong `maxOf` (`core-109`) biên dịch được; JDK 20 dùng CLDR 42 với U+202F trước AM/PM (`core-097`, JDK-8284840) đúng; `cacheSeconds` mặc định -1 = cache forever (`core-096`) đúng. Các câu còn lại trong phần mới (`core-071, 073, 074, 080, 081, 082, 084, 085, 087, 088, 090, 091, 092, 093, 095, 108`) không phát hiện lỗi kỹ thuật.
- Nghiệm thu: `node scripts/validate.js` → OK (cảnh báo frontend/path/index cũ là có sẵn, ngoài file sở hữu); `node scripts/check-owned.js tasks/T3732R-review.md` → `check-owned: OK`.
