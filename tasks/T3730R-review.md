# T3730R — Fact-check nội dung mới của T3730

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3730 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `jvm-112`: đã đối chiếu flag `ZGenerational` (JDK 21 cần bật tường minh, JDK 23 mặc định theo JEP 474), mặc định IHOP 45%, `ConcGCThreads`, cú pháp `-Xlog` và cơ chế allocation stall/CPU throttling — không phát hiện lỗi kỹ thuật, giữ nguyên.
- `jvm-113`: (1) Bảng ngân sách ghi heap committed đo bằng `RuntimeMXBean` — sai API (bean này không cung cấp heap), sửa thành `MemoryMXBean`. (2) Số học ngân sách không khớp bảng: ngoài heap = 450 + 180 + 170 + 256 = 1.056 MB (không phải 950 MB), nên heap tối đa còn lại là 2.048 − 1.056 − 150 ≈ 842 MB, tức `MaxRAMPercentage` ≈ 41% (không phải 948 MB/46%); đặt lại ví dụ trong bài thành khoảng 40% cho khớp. (3) Ví dụ quy kết Tomcat giữ một platform thread chờ đọc cho mỗi kết nối WebSocket — sai với Tomcat NIO mặc định (thread chỉ được cấp khi có dữ liệu xử lý, kết nối idle không giữ thread); sửa thành mô hình thread-per-connection dạng blocking của service.
- `jvm-114`: (1) Số liệu allocation mâu thuẫn nội bộ: 180 MB/s trên vùng trẻ “vài trăm MB” không thể 20 giây mới đầy, và 55 MB/s không thể giãn khoảng cách young GC lên 3 phút trên heap 4 GB. Sửa đồng bộ ở tóm tắt/cơ chế/ví dụ/trả lời mẫu thành 18 MB/s trên vùng trẻ khoảng 360 MB (đầy sau ~20 giây), sau tối ưu ~6 MB/s (giảm ~70%) và young GC giãn thành khoảng 1 phút/lần. (2) Tóm tắt quy kết việc giảm allocation cho `StringBuilder` — trên Java 9+ nối chuỗi một biểu thức dùng `invokedynamic` (JEP 280) nên `StringBuilder` thủ công tự nó không giảm allocation; phần tốn thật là tạo chuỗi log trong từng vòng lặp, đã sửa câu này thành “bỏ việc tạo chuỗi log trong từng vòng lặp”.
- Đã chạy `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, và `node scripts/check-owned.js tasks/T3730R-review.md` → `check-owned: OK`.
