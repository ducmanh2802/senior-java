# T3037R — Fact-check nội dung mới của T3037

Status: DONE
Agent: opencode
Owns: `js/data/lessons-concurrency.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3037 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa lỗi trong `lessons-concurrency.js` (bài mới của T3037 chưa review):
- `lesson-concurrency-005.body`: sơ đồ `~~~flow` "Virtual thread mount/unmount vòng đời" dùng cú pháp mũi tên không hợp lệ `blocking -->|có| unmount` / `blocking -->|không| run` (~~~flow chỉ hỗ trợ `->`, `-->`, `<->`, `-->`) → đổi thành cạnh có nhãn `blocking --> unmount[...]: có` và `blocking --> run: không`, đồng thời giữ khai báo node `unmount`.
- Cùng block: 3 nhãn node vượt quá giới hạn 40 ký tự của `~~~flow` ("Unmount: copy frame<br/>sang heap, trả carrier" = 46, "Chờ dữ liệu/điều kiện<br/>trong hàng đợi scheduler" = 51, "Dữ liệu sẵn sàng<br/>(socket ready, notify...)" = 47) → rút gọn còn dưới 40 ký tự.

Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không chạm file sở hữu của task khác (lessons-spring.js… có lỗi cũ, không phải của task này).

Xác minh:
- `node scripts/validate.js js/data/lessons-concurrency.js` → OK — không có lỗi.
- `node scripts/test-lessons.js` → Lesson exercises OK: 545/545.
