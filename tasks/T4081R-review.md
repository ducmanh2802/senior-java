# T4081R — Fact-check nội dung mới của T4081

Status: DONE
Agent: opencode
Owns: `js/data/labs-incident.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4081 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review 2 lab mới của T4081 trong `js/data/labs-incident.js`: `lab-incident-068` (đĩa đầy vì log không xoay) và `lab-incident-069` (đổi package event Kafka). Giữ nguyên id, level, số artifact/câu hỏi/hint/rubric và tags; không thêm/xoá mục, không sửa nội dung ở HEAD. Chỉ sửa lỗi kiến thức/markup/viết dấu.

### lab-incident-068
- Viết lại bằng tiếng Việt có dấu đầy đủ (bản cũ không dấu, vi phạm luật T4081).
- Sửa cách xử lý khẩn cấp: `truncate -s 0` file log đang ghi để giải phóng đĩa ngay; giải thích Logback giữ file descriptor và file sparse (offset cũ). Bản cũ nói `rm` file active cũng giải phóng dung lượng — sai: nếu không restart, Logback vẫn giữ inode đã xoá, dung lượng không giải phóng và log không thấy. Chỉ `rm` file đã xoay (`.log.1`) hoặc `rm` + restart.
- Sửa `maxHistory`: là số kỳ (ngày) giữ, không phải số file; pattern ngày có thể có nhiều file `%i`/ngày; `totalSizeCap` mới là giới hạn tổng. Bỏ cách tính "30 file".
- Artifact `logback-spring.xml`: bỏ `LOG_PATH`/`LOG_FILE` thừa (file dùng đường dẫn trực tiếp, tránh cấu hình không dùng).
- Artifact `du-log.txt`: thêm comment giải thích ~3.9 GB còn lại nằm ngoài hai đường dẫn được quét (hệ điều hành/JAR/file khác), khớp với `df` 20G dùng.

### lab-incident-069
- Sửa `ClassNotFoundException` trong `consumer-error.log`, scenario, answer và rubric từ lớp cũ `vn.shopvn.order.event.OrderCreatedEvent` sang lớp mới `vn.shopvn.order.event.v2.OrderCreatedEvent`, khớp header `__TypeId__` (bản cũ báo lỗi lớp cũ trong khi header gửi lớp mới → mâu thuẫn).
- Sửa hint 2: `Class.forName` với tên lớp **mới** v2 (bản cũ nói tên lớp cũ → sai, lớp cũ có trong classpath).
- Làm rõ `trusted.packages`: lớp v2 không có trong classpath → `ClassNotFoundException`; nếu có lớp nhưng không được liệt kê → bị từ chối "not in trusted packages". Không khẳng định trusted packages là nguyên nhân chính khi lớp v2 chưa có trên classpath.
- Sửa lỗi đánh máy/chiều: "tin cayt" → "tin cậy", "Con fluct" → "Nhờ đó", "produktion" → "sản xuất", "quan sinh" → "quan sát", "accumulates" → "tích tụ", "alias/alias" làm rõ, "trusted prost" → `trusted.packages`, "kep luong" → "kể lại".
- Làm rõ `spring.json.value.default.type` chỉ là fallback khi message không có header/không khớp; message có header lớp v2 vẫn cần trusted packages chứa v2 (và lớp v2 trên classpath) hoặc type mapping.
- Giữ nguyên 5 artifact, 3 câu hỏi, 3 hint, 5 rubric và tags.

### Kiểm tra
- `node --check js/data/labs-incident.js` → OK.
- `node scripts/check-owned.js tasks/T4081R-review.md` → `check-owned: OK (js/data/labs-incident.js)`.
- `node scripts/validate.js labs-incident.js` → 0 lỗi thuộc file này (chỉ còn cảnh báo index-light.js stale do dữ liệu khác).
- Full `node scripts/validate.js` hiện còn lỗi **không thuộc file của tôi**: `js/data/lessons-jvm.js` lỗi cú pháp (task T4082 đang thêm bài, mtime file không đổi, đang dở) làm `path.js` thiếu `lesson-jvm-*` và `index-light.js` stale. Theo luật ownership không sửa file khác; sau T4082 sửa xong và chạy `node scripts/build-light-index.js`, full validate sẽ OK. File của tôi đã pass targeted validate và check-owned.
