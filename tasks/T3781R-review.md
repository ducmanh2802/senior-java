# T3781R — Fact-check nội dung mới của T3781

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3781 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới của T3781 trong `js/data/lessons-jvm.js` (lesson-jvm-047, lesson-jvm-048). Đã kiểm chứng thực tế bằng JDK 17.0.12 trên máy (chương trình deadlock bằng `ReentrantLock`, dump bằng `jcmd Thread.print`/`jstack` có và không có `-l`, thử `-m`, `jhsdb jstack --help`).

Các lỗi kỹ thuật đã sửa, đều trong lesson-jvm-047:

- Khẳng định "thiếu `-l` thì mục `Found one Java-level deadlock` cũng không báo" đối với deadlock `ReentrantLock` là SAI. Thực tế trên JDK 17, bộ phát hiện deadlock của JVM vẫn in mục đó kể cả khi dump không có `-l`. Cờ `-l` chỉ thêm mục `Locked ownable synchronizers:` trong khối từng thread. Đã sửa câu này ở thân bài (mục "Tùy chọn -l", gồm cả tiêu đề mục và tên mục được trích dẫn), ở mục tiêu `goals`, và trong `explain` của câu trắc nghiệm thứ nhất của bài.
- Lệnh bịa/không dùng được trên JDK 17: `jcmd <pid> Thread.print -m` (JDK 17 báo "Unknown argument '-m'"; `Thread.print` chỉ nhận `-l` và `-e`) và `jstack -m <pid>` với tiến trình đang chạy (báo lỗi và chỉ sang `jhsdb`). Đã thay bằng cách đúng: `jhsdb jstack --mixed --pid <pid>` (thêm `--locks` nếu muốn kèm thông tin lock).

lesson-jvm-048: không có lỗi kỹ thuật — đã đối chiếu các API (`LinkedHashMap` access-order/`removeEldestEntry`, Caffeine `maximumSize`), phép tính hậu quả của key chứa nonce trong ví dụ, và lời giải mẫu của bài tập; không sửa gì.

Đã chạy `node scripts/build-light-index.js` (sinh lại `js/data/index-light.js`, thêm đúng 2 mục lesson-jvm-047/048), `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/test-lessons.js` → `Lesson exercises OK: 668/668`, và `node scripts/check-owned.js tasks/T3781R-review.md` → `check-owned: OK`. Không commit.
