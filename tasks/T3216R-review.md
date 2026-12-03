# T3216R — Fact-check nội dung mới của T3216

Status: DONE
Agent: kilo
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3216 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check nội dung MỚI của T3216 trong `js/data/lessons-jvm.js` (chỉ `lesson-jvm-033` thay đổi; `lesson-jvm-029`/`034` là context, không đụng — xác nhận qua `git diff HEAD`).
- **Không có lỗi kiến thức / markup / chữ nước ngoài** ở `lesson-jvm-033`. Đã kiểm tra các điểm dễ sai:
  - Công cụ: `jcmd <pid> Thread.print -l`, `jstack <pid>`, `jcmd <pid> Thread.dump_to_file <file>` đều đúng; `-l` in "Locked ownable synchronizers" (ReentrantLock/Condition) — chính xác.
  - Phân biệt `BLOCKED` (chờ monitor) vs `WAITING/TIMED_WAITING` (park/await, thread pool rảnh) — đúng; chỉ đếm BLOCKED cho hot monitor — đúng.
  - "Hot monitor" = object address bị nhiều thread BLOCKED chờ nhất; cách lấy max qua các dump nhất quán với code `hotMonitor()` — đúng.
  - Thread kẹt = có mặt ở mọi dump + cùng trạng thái + cùng object address; phân biệt với deadlock (vòng chờ, "Found one Java-level deadlock") — đúng.
  - Số liệu ví dụ đời thực nhất quán (p99 60 ms→3,2 s→70 ms; 120 thread; hot monitor 0x...2c00) — không mâu thuẫn.
  - Markup: chỉ dùng `{{...}}`, `~~~bash/text`, `>`; không backtick, không `${` — hợp lệ.
- Kiểm chứng:
  - `node --check js/data/lessons-jvm.js` → OK.
  - `node scripts/test-lessons.js lesson-jvm-033` → reference PASS 5/5, starter biên dịch được và KHÔNG pass hết (script in "Lesson exercises OK: 1/1").
  - `node scripts/validate.js`: KHÔNG có lỗi nào ở `lessons-jvm.js` (grep "lessons-jvm" → rỗng).
- `validate.js` vẫn in LỖI ở các file KHÁC không thuộc task này (lessons-autotest.js — flow; projects.js/path.js — related/question không tồn tại; index-light.js — cũ). Theo luật 3 AGENTS.md, không tự sửa file ngoài quyền sở hữu; đề nghị integrator/task chủ sở hữu xử lý. Không chạy `build-light-index.js` vì task review không đổi dữ liệu và `index-light.js` thuộc integrator.
- Không commit (theo luật 4).
