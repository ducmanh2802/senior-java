# T3622R — Fact-check nội dung mới của T3622

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3622 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check toàn bộ nội dung mới của T3622 trong `js/data/q-concurrency-jvm.js` (git diff HEAD). Sửa 1 lỗi, còn lại đã kiểm tra và đúng:

- **jvm-027 (playbook OOM/Kubernetes) — ĐÃ SỬA:** sơ đồ phân loại ghi "Error, exit 3" vô điều kiện cho JVM OOM. Thực tế exit 3 chỉ có khi bật `-XX:+ExitOnOutOfMemoryError` (đã kiểm chứng bằng JDK 17 trên máy: OOM mặc định thoát mã 1, bật cờ thì thoát mã 3). Đã sửa thành "exit 3 khi bật cờ ở Pha 0; không bật thì thường exit 1". Phần OOMKilled/exit 137 (kernel SIGKILL, không heap dump) đúng, giữ nguyên.
- **concurrency-001 (volatile/happens-before):** câu ví dụ counter++ trên volatile đổi từ khoảng số cụ thể sang "thiếu nhiều đơn vị" — đúng và an toàn; `AtomicInteger.incrementAndGet()` luôn đúng 200.000. Các bullet "Lỗi hay gặp" về partition/commonPool bị đặt nhầm trong câu này đã được gỡ đúng (nay nằm ở concurrency-115).
- **jvm-016 (mạnh yếu của reference):** strong/soft/weak/phantom trong khối text đúng: soft chỉ bị thu khi heap căng, weak bị clear ở GC kế tiếp khi chỉ còn weak, phantom `get()` luôn null và chỉ báo qua ReferenceQueue.
- **jvm-020 (GC roots/reachability):** vòng Session A <-> Session B không tới được từ root thì là rác — đúng với tracing GC.
- **concurrency-028 (publish qua cờ ready):** chiều happened-before ghi value (release) -> ghi ready, đọc ready (acquire) -> đọc value — đúng.
- **jvm-029 (OmitStackTraceInFastThrow):** nhánh chưa đạt ngưỡng thì tạo NPE mới + fillInStackTrace, đạt ngưỡng thì ném instance dựng sẵn không stack trace — đúng cơ chế; con số 100–200 frame khớp với văn xuôi có từ HEAD của cùng câu.
- **jvm-039 (G1 RSet):** RSet của Region 7 ghi các region trỏ vào nó, mixed GC chỉ quét root + các region đó thay vì toàn heap — đúng về ý chính.
- **concurrency-071 (interrupt):** sleep/wait/join/take xoá cờ + ném InterruptedException; `LockSupport.park` trả về sớm nhưng giữ nguyên cờ (đã kiểm chứng bằng chương trình JDK 17 thật: park returned, interrupted=true); chờ `synchronized` không kiểm tra cờ — đều đúng.
- **jvm-082 (safepoint):** chuỗi chạy Java -> cần safepoint -> tất cả dừng -> VMThread làm việc -> chạy tiếp đúng trình tự, chỉ là ASCII text thay cho ~~~seq.
- **concurrency-115 (partition/Amdahl):** 4 bullet "Lỗi hay gặp" được thêm đúng chỗ và đúng kỹ thuật, gồm commonPool mặc định có parallelism = số core − 1 nên job cần 4 core chỉ có 3 worker. Câu trả lời mẫu thêm câu nhấn mạnh partition độc lập — đúng ý, không sai kiến thức.

Không phát hiện ký tự Trung/Nhật/Hàn lẫn vào phần thêm mới (đã quét). `node scripts/validate.js` → OK (còn 3 cảnh báo cũ về related/search index và PATH, không thuộc file này). Không chạy test-lessons vì file sở hữu không chứa bài học.
