# T4018R — Fact-check nội dung mới của T4018

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4018 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Lỗi đã sửa (jvm-122):
- Thay `-XX:+PrintNMTStatistics` (flag không tồn tại trong JDK; NMT chỉ xem qua `jcmd VM.native_memory`) bằng `{{jcmd <pid> VM.native_memory summary}}` lặp lại.
- Sửa `jcmd GC.run_finalization` → `{{jcmd <pid> GC.run_finalization}}`: thêm thiếu `<pid>` và bao bọc bằng `{{}}` markup theo quy ước inline code.

jvm-121, jvm-123: không có lỗi kỹ thuật/markup/chữ nước ngoài.

validate.js: không báo lỗi nào trong `q-concurrency-jvm.js`. Các lỗi còn lại (`q-english.js`, `labs-thread-test.js`, `projects.js`, `index-light.js` cũ) là lỗi đã có trước, không do file này. `build-light-index.js` không chạy được do lỗi cú pháp sẵn có trong `q-english.js` (line 19409), nên `index-light.js` chưa sinh lại — không phải do thay đổi này.
