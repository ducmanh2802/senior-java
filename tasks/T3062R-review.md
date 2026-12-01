# T3062R — Fact-check nội dung mới của T3062

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3062 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong 3 câu mới (modern-089, modern-090, modern-091) của file sở hữu — đã chứng thực lại từng điểm: Java 25 LTS GA 16/9/2025; JEP 485 Stream Gatherers final JDK 24; JEP 506 Scoped Values, JEP 511 Module Import Declarations, JEP 513 Flexible Constructor Bodies final JDK 25; JEP 519 Compact Object Headers là product opt-in (`-XX:+UseCompactObjectHeaders`, tắt mặc định) JDK 25; JEP 491 JDK 24, hệ thống `jdk.tracePinnedThreads` bị gỡ JDK 24; sự kiện JFR `jdk.VirtualThreadPinned`; các API mẫu (`windowFixed`, `ScopedValue`, câu lệnh trước `super()`, `import module java.base;`) chính xác. Markup hợp lệ (không backtick, không `${` trong template literal), refs trỏ tới openjdk.org/jeps có thật. Không sửa gì trong file (không lỗi kỹ thuật). `index-light.js` đã có 3 id mới; counts khớp (modern 90 câu hỏi).

`node scripts/validate.js` không đạt OK trong môi trường này do lỗi cú pháp đã có sẵn ở `lessons-jvm.js:10723` làm hỏng `require('./build-light-index.js')` — file không thuộc task này, để nguyên theo quy tắc 3 AGENTS.md, không liên quan đến nội dung q-java.js.