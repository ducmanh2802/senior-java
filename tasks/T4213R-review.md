# T4213R — Fact-check nội dung mới của T4213

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4213 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Sửa lỗi kỹ thuật trong nội dung mới (jvm-127, jvm-128, jvm-129), giữ nguyên phần đã có ở HEAD, không thêm/xoá mục:

- jvm-129: `jdk.jfr.Event` **không có method `begin()`** — event custom gán field rồi `commit()`. Sửa ở 2 chỗ (mục Cơ chế và Trả lời mẫu khi phỏng vấn): "ghi bằng begin()/commit()" → "ghi bằng commit() sau khi gán giá trị field".
- jvm-127: ví dụ code đọc file 200 MB với region 4 MB ghi nhầm "~38 region" → đã sửa thành "~50 region" (200/4 = 50; con số 38 chỉ đúng với file 150 MB trong ví dụ đời thực).

jvm-128 (MaxRAMPercentage/RSS/AlwaysPreTouch) và các số liệu còn lại kiểm tra lại: đúng với JDK 17/21, G1, ZGC, JFR (trường `weight` của ObjectAllocationSample và JDK 16+ cùng qui ước file này, xem dòng 14953/15311).

validate.js: không có lỗi nào thuộc js/data/q-concurrency-jvm.js (check-owned: OK). validate.js toàn repo không đạt OK do lỗi đã có trước ở file không sở hữu: quiz-ops.js bị lỗi cú pháp (khác agent thêm vào worktree, HEAD parse được) chặn build-light-index, cùng lỗi cũ liên quan lessons-security.js/projects.js/path.js. index-light.js đã có jvm-127/128/129.
