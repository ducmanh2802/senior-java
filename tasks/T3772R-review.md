# T3772R — Fact-check nội dung mới của T3772

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3772 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- qz-devops-216: sửa "build context mặc định là thư mục chứa Dockerfile" thành thư mục được chỉ định khi build (thường là `.`); sửa bullet layer cache (file bị ignore không nằm trong context nên không làm thay đổi nội dung COPY; layer dependency được cache khi pom không đổi) — bản cũ gán sai cơ chế cho `.dockerignore`.
- qz-devops-217: sửa typo "proces" → "process" trong Senior tip. Còn lại đúng (exec liveness fail → kubelet restart container, giữ Pod IP).
- qz-devops-218: bỏ từ nước ngoài lẫn vào "rezerv" (option C + giải thích) → "dành trước"; sửa "kubelet giữ mức này khi xếp Pod" → scheduler dùng request để xếp Pod, tổng request không vượt CPU allocatable (không phải tổng số core); rõ công thức HPA = CPU dùng thực tế / CPU request.
- qz-devops-219: sửa phát biểu tuyệt đối sai "Pod Guaranteed không bao giờ bị kubelet evict" → Guaranteed bị evict sau cùng (BestEffort → Burstable → Guaranteed; chỉ khi không còn lựa chọn khác mới evict Guaranteed), vượt memory limit thì container bị OOMKilled; senior tip "tránh bị evict" → "giảm nguy cơ bị evict". Phần request mặc định = limit khi chỉ khai báo limit thì đúng, giữ nguyên.
- qz-devops-220 (lỗi kiến thức nghiêm trọng nhất): phương án gốc "Controller có thể xoá một Pod cũ ngay khi Pod mới được tạo, không cần đợi Ready" thực ra ĐÚNG trong giới hạn maxUnavailable=1 (tạo 2 Pod surge chưa Ready rồi xoá 1 Pod cũ vẫn còn 9 Ready; khớp thuật toán deployment controller: maxScaledDown = allPodsCount − minAvailable − newRSUnavailable), nên câu hỏi có 3 đáp án đúng mâu thuẫn đáp án [0,2]. Đã sửa phương án này thành phát biểu sai rõ ràng "xoá toàn bộ Pod cũ ngay khi Pod mới vừa được tạo, bất kể đã Ready hay chưa" (giữ nguyên vị trí/answer [0,2], không thêm/xoá mục) và sửa tương ứng phần Quy trình, bullet "vì sao sai" và senior tip ("ít ảnh hưởng, vẫn còn ít nhất 9 Pod cũ Ready"). Các ý còn lại (maxSurge 12 Pod, không tự rollback, ProgressDeadlineExceeded sau 600s) đúng.
- qz-devops-221: không có lỗi kiến thức (Chart.yaml bắt buộc; values.yaml/templates/charts tuỳ chọn; thứ tự ưu tiên values: mặc định → -f → --set) — không sửa.
- qz-devops-222: sửa hạn cache "tự động xoá sau 7 tuần" → "xoá nếu không được truy cập trong 7 ngày" (theo GitHub Docs); sửa ô artifact "chỉ lưu trong thời gian chạy workflow" → lưu theo thời gian lưu giữ, mặc định 90 ngày (khớp senior tip sẵn có). Phân biệt artifact/cache và YAML mẫu đúng.
- qz-devops-223: sửa dịch thuật ngữ "phần trăm (percentile)" → "phân vị (percentile)" ở q và explain (p99 là phân vị 99, không phải phần trăm); bỏ nhận định sai "gauge mỗi request một giá trị làm cardinality exploding" → avg_over_time trên gauge không suy ra được phân bố latency; bổ sung điều kiện tổng hợp histogram là các instance dùng cùng bucket. Kết luận Summary không tổng hợp được, Histogram + histogram_quantile đúng.
- qz-devops-224: sửa markup ở option 0 (bỏ backtick quanh tiền tố key, dùng {{runner.os}}); senior tip "verify"/"fallback phần mềm" → "kiểm tra"/"fallback". Cơ chế key đổi → miss, restore-keys theo tiền tố, cache immutable đúng.
- qz-devops-225: sửa cơ chế rate() khi reset bị nói ngược/vô nghĩa ("dự báo lại giá trị trước reset", "tính toán lại dựa trên giá trị trước reset", "dấu nhác giả") → rate()/increase() coi lượng tăng sau reset là giá trị hiện tại tính từ mốc 0; sửa bullet "chỉ xử lý reset hợp lệ về 0" → Prometheus coi mọi lần giảm là reset về 0 nên giảm do lỗi instrumentation cho kết quả sai. increase() xử lý reset và không dùng rate() cho gauge thì đúng.
- Kiểm tra: `node --check js/data/quiz-ops.js` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3772R-review.md` → `check-owned: OK`. Không chạy test-lessons vì task này chỉ gồm câu trắc nghiệm quiz-ops (không có bài học mới). Có chạy `node scripts/build-light-index.js` theo AGENTS mục 2.6 để file sinh tự động `index-light.js` khớp dữ liệu. Không git commit.
