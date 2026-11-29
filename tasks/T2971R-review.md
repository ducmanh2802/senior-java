# T2971R — Fact-check nội dung mới của T2971

Status: DONE
Agent: opencode
Owns: `js/data/sd-problems.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2971 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã sửa (chỉ nội dung MỚI của T2971, không đụng HEAD):

**sd-075 (Hệ thống log tập trung) — lỗi nặng:**
- `reference`: XOÁ TOÀN BỘ đoạn "suy nghĩ nội bộ" bị rò rỉ vào đáp án (các dòng "Oops — calculation error…", "Let me use…", "These numbers are fine…", "Let me redo the table…", "OK consistent.") nằm giữa bảng ước lượng và mục 3. Đây là lỗi model free để lộ monologue, làm hỏng đáp án.
- `reference` mục 2: bảng ước lượng mâu thuẫn với đề (đề ghi 500 dòng/giây/dịch vụ nhưng bảng lại tính theo 20 dòng/giây). Đã viết lại bảng theo đúng 500 dòng/giây, số học nhất quán: 100.000 dòng/giây → 20 MB/giây → 1,7 TB/ngày thô → 3,4 TB/ngày JSON → nóng 7 ngày ~2,4 TB (x3 bản sao ~7 TB SSD) → lạnh ngày 8-30 ~39 TB thô → parquet ~4 TB.
- `phases[Estimation]`: sửa lại số liệu sai (1,7 GB/giờ, 41 GB/ngày, 700 GB, 2,1 TB, 300-400 GB đều sai) cho khớp bảng mới; sửa "van ban thuần" → "van ban thuong".
- `phases[Requirements]`: "truy vết demande" (tiếng Pháp) → "truy vết yêu cầu (tracing)".
- `phases[High-level]` + `reference`: "miligiay" → "mili giây"; "van ban thuần" → "van ban thuong".
- `reference` mục 5.6: "Alertmanager đọc số liệu từ Elasticsearch" là sai kỹ thuật (Alertmanager không query Elasticsearch; nó nhận alert từ Prometheus và gửi thông báo). Sửa thành Kibana Alerting/ElastAlert đọc số liệu từ Elasticsearch rồi gửi Alertmanager chuyển tiếp tới Slack.
- `followups`: "sinh log突 như 100 lần" (ký tự Trung 突) → "sinh log đột ngột gấp 100 lần".
- Sửa "chi phí vờt" → "chi phí vọt" (2 chỗ, sd-074 và sd-075).

**sd-074 (Nền tảng form):** nội dung kỹ thuật đúng, chỉ sửa lỗi chính tả/chữ lẫn:
- "mạng chập chryn" → "mạng chập chờn" (2 chỗ).
- followup "Webhook mục tiêuDown 6 tiếng" (chữ Anh lẫn) → "Webhook mục tiêu bị sập 6 tiếng".

**Không sửa (theo luật task):** các phase guide viết không dấu (văn phong, không phải lỗi kiến thức); "văn bản thuần" trong reference sd-075 (cách dùng từ, không sai kiến thức).

**Nghiệm thu:** `node --check js/data/sd-problems.js` → OK. `node scripts/validate.js`: KHÔNG có lỗi nào thuộc `sd-problems.js`. Các lỗi còn lại đều là tồn đọng từ task khác (q-java.js lỗi cú pháp dòng 15091, bugs.js/lessons-*.js/path.js/quiz-autotest.js/undefined.js…), KHÔNG thuộc quyền sở hữu của task này. `index-light.js: đã cũ` không rebuild được vì `scripts/build-light-index.js` crash ngay tại `q-java.js` (file của task khác) — cần integrator/task sở hữu q-java.js xử lý trước.
