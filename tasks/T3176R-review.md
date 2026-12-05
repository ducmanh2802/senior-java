# T3176R — Fact-check nội dung mới của T3176

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3176 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- jvm-088: sửa lỗi kỹ thuật "ZGC generational là mặc định (JEP 439) tại JDK 21" — sai. Ở JDK 21 GenZGC **phải bật `-XX:+ZGenerational`** (JEP 439), chỉ trở thành mặc định ở JDK 23 (JEP 474), chế độ cũ bị gỡ ở JDK 24 (JEP 490). Sửa ở phần tóm tát và mục 3 ("Hành vi mới"). Không thêm/xoá mục, không đụch nội dung HEAD khác.
- jvm-087 (hs_err_pid/SIGSEGV): kiểm tra kỹ thuật và markup — OK (SIGSEGV=0xb, khung J/j/V/C, -XX:ErrorFile=%p, -Xcheck:jni, exit 139/134…), không lỗi cần sửa.
- `node --check js/data/q-concurrency-jvm.js`: OK. `node scripts/build-light-index.js --check`: OK.
- `node scripts/validate.js`: không báo lỗi mới từ file sở hữu. Các LỖI còn lại (`lessons-nextjs.js` track frontend, cảnh báo `path.js`, `related-index.js` cũ) nằm trong file **không sở hữu** và đã tồn tại trước (không có trong `git diff --name-only` của tôi) — không sửa theo quy tắc 3 AGENTS.md.
