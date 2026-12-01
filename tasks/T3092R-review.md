# T3092R — Fact-check nội dung mới của T3092

Status: DONE
Agent: opencode
Owns: `js/data/q-english.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3092 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (chỉ nội dung mới của T3092 trong js/data/q-english.js, ids english-287–290; không đụng nội dung HEAD, không thêm/xoá mục):
- english-287: sai số "riêng cấu trúc đã ngốn hơn 500 MB" → "khoảng 384 MB" (mảng bucket 64 MB + node 320 MB, khớp phân tích bên dưới). Typo "lãng mạn bộ nhớ" → "lãng phí bộ nhớ".
- english-287: "FastUtil Object2LongOpenHashMap (không boxing khóa)" sai — khóa Long vẫn bị boxing, chỉ giá trị long không boxing. Sửa đoạn ví dụ đời thực và trả lời mẫu Anh theo đó.
- english-289: "Thêm cột NOT NULL có default trên bảng lớn: khóa bảng lâu, gây downtime" sai với PostgreSQL 11+ (default hằng số không ghi lại toàn bộ bảng) → sửa thành "khóa riêng bảng (ACCESS EXCLUSIVE) khi thay đổi siêu dữ liệu — nên tách khỏi release code".
- `node --check js/data/q-english.js`: OK. `node scripts/validate.js q-english.js`: 0 lỗi cụ thể file.
- `node scripts/validate.js` toàn bộ: không in OK do `js/data/q-devops.js` trong working tree bị lỗi cú pháp (backtick chưa thoát trong template literal tại `...trên \`main\` branch...`) — file không do task này sở hữu (quy tắc 3 AGENTS.md), không được sửa. index-light.js không ảnh hưởng bởi sửa đổi này (chỉ trường `a` đổi, không đổi id/topic/level/q).
