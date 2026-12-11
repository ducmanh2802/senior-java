# T3479R — Fact-check nội dung mới của T3479

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3479 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `lab-incident-063` (showsettings-sau): `native.encoding`/`sun.jnu.encoding` bị ghi thành UTF-8 sau nâng JDK — sai: JEP 400 chỉ đổi charset mặc định (`file.encoding`), hai property này theo locale/đường dẫn file nên vẫn MS949. Đã sửa thành MS949, bỏ dòng `Picked up JAVA_TOOL_OPTIONS=-Dfile.encoding=UTF-8` (diff deploy gỡ hẳn JAVA_TOOL_OPTIONS).
- `lab-incident-063` (showsettings-truoc): bỏ dòng `native.encoding` (property chỉ có từ JDK 17, không xuất hiện trên JDK 11); bỏ `-Dsun.jnu.encoding=MS949` khỏi diff + dòng Picked up (không ghi đè được bằng `-D`, platform/locale quyết định), sửa hunk header diff thành `@@ -1,4 +1,3 @@`.
- `lab-incident-063` (xxd-head.txt): dump cũ tự mâu thuẫn (dòng 17 byte, số điện thoại/bản ghi 2 sai offset so với layout 30/40/30, bản ghi 2 ở byte 64 thay vì 100). Viết lại dump đúng 16 byte/dòng: tên MS949 thật ở byte 30–69 (12 chữ Hàn = 24 byte + 16 dấu cách đệm), số điện thoại ở byte 70–99, `KH0002` ở byte 100 (0x64); cập nhật mọi dẫn chứng "10 byte = 5 chữ" theo dump mới.
- `lab-incident-063` (job.log + dẫn chứng): byte `ED 95 8C` thực ra là UTF-8 hợp lệ (U+D58C) và không có trong dump — thay bằng byte B1 tại offset 30 (continuation byte đứng một mình, không hợp lệ trong UTF-8), các WARN offset 32/34 nằm trong trường tên; sửa 200/5000 = 4,00% (không phải 3,96% như cũ).
- `lab-incident-063` (cơ chế lệch trường): câu cũ "1 chữ Hàn (2 byte) thành 1 ký tự thay thế" sai hướng — đọc MS949 bằng UTF-8, một cặp byte có thể thành 2 ký tự thay thế hoặc 1 ký tự UTF-8 sai khác, nên độ dài chuỗi giải mã thay đổi và `substring` theo ký tự xê dịch khỏi byte offset 30/70. Đã sửa ở Tóm tắt/nguyên nhân/hint 3.
- `lab-incident-063` (sửa ngắn hạn): `-Dfile.encoding=MS949` không được hỗ trợ trên JDK 18+ (chỉ `UTF-8`/`COMPAT`), và COMPAT chỉ khôi phục MS949 vì `native.encoding` vẫn MS949 — sửa ở answer + rubric, bỏ gợi ý "JAVA_TOOL_OPTIONS ép MS949"; thêm rollback vào Phòng ngừa cho khớp rubric.
- `lab-incident-063` (DocFileCu.java): thêm dấu đóng class còn thiếu trong artifact, sửa comment "mã định cục" thành "charset mặc định của JVM".
- Kiểm chứng: `node --check js/data/labs-incident.js` OK; `node scripts/validate.js labs-incident.js` không báo lỗi nào cho file này (chỉ còn lỗi `index-light.js` cũ mà validator luôn báo — file sinh tự động, integrator chạy `build-light-index.js` khi tích hợp). Chạy validate toàn bộ worktree chung vẫn báo lỗi ở file của agent khác đang sửa dở (`q-java.js`, `q-scenario.js`, `lessons-jvm.js`, file lẻ `labs-incident.clean.js`) — ngoài quyền sở hữu, không sửa.
