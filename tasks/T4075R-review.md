# T4075R — Fact-check nội dung mới của T4075

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4075 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Phạm vi: chỉ 10 câu mới `qz-devops-246`..`qz-devops-255` trong `js/data/quiz-ops.js` (xem `git diff HEAD -- js/data/quiz-ops.js`). Không sửa nội dung ở HEAD, không thêm/xoá mục.

Đã sửa theo id:
- `qz-devops-246`: `-Djarmode=layertool` là mode không tồn tại (bản cũ là `layertools`, 3.3+ là `tools`) và lệnh thiếu `--layers` nên không tách layer → đổi thành `java -Djarmode=tools -jar app.jar extract --layers`, ghi chú bản cũ `layertools`. Dockerfile: đổi `COPY ... ./dependencies/` etc. thành `COPY ... ./` (đưa nội dung layer lên gốc để tái tạo cấu trúc jar) và `ENTRYPOINT` sang `org.springframework.boot.loader.launch.JarLauncher` (package của 3.3+); thêm câu bật layered trong build plugin.
- `qz-devops-251`: markup vỡ `{{maven-linux-<bam pom.xml>}}` → key gồm tiền tố `maven-linux-` + băm `pom.xml` qua `hashFiles` (mẫu `**/pom.xml`); khối YAML đã đúng `\${{ hashFiles('**/pom.xml') }}`.
- `qz-devops-255`: sai cơ chế — mặc định resources do API server (admission controller LimitRanger) chèn khi tạo Pod, không phải kubelet → sửa ở option 3 và phần **Tóm tắt**.

Không có lỗi kỹ thuật: `qz-devops-247`, `248`, `249`, `250`, `252`, `253`, `254` (đã rà API/flag/mặc định/công thức; HPA 2×150%/50% = 6, limit 1Gi/25% = 256Mi, layer order Helm, Prometheus counter/gauge/histogram đều đúng). Đáp án và `multi` hợp lệ, phân bố 0/1/2/3 và [0,2]/[1,2].

Kiểm tra:
- `node --check js/data/quiz-ops.js` OK; `node scripts/check-owned.js tasks/T4075R-review.md` → `check-owned: OK`.
- 10 object load đúng trong Node: 4 options không trùng, `answer`/`multi` hợp lệ.
- `node scripts/validate.js js/data/quiz-ops.js` → không lỗi nào thuộc `quiz-ops.js`; chỉ còn cảnh báo `index-light.js` stale (file generated, đã chứa đủ 10 id mới; stale do dữ liệu khác đổi sau lần build).

Lỗi ngoài phạm vi (không sửa, không sở hữu):
- `js/data/lessons-jvm.js:15920` lỗi cú pháp: dấu backtick trong template literal quanh `{{|}}` (file thuộc T4082, Status TODO). Full `node scripts/validate.js` dừng ở đây + 47 lỗi `path.js` vì `lesson-jvm-*` không load được, nên chưa thể in `OK — không có lỗi.` cho đến khi T4082 sửa.
- `js/data/index-light.js`, `related-index.js`, `search-index.js` stale do dữ liệu agent khác đổi sau lần build cuối; không tự regenerate vì không thuộc file tôi sở hữu (index-light đã có đủ 10 id mới).

Không git commit/push, không sửa file khác, không kill process, không mở browser.

Xác thực lại (lần chạy hiện tại):
- `node --check js/data/quiz-ops.js` → OK
- `node scripts/check-owned.js tasks/T4075R-review.md` → `check-owned: OK (js/data/quiz-ops.js)`
- `node scripts/validate.js` → 0 lỗi thuộc `quiz-ops.js` (grep "quiz-ops"/"devops-2" = 0); lỗi còn lại là `lessons-jvm.js` (thuộc T4082, không sở hữu) và `index-light.js` stale (dữ liệu agent khác đổi, không regenerate vì không sở hữu file này)
