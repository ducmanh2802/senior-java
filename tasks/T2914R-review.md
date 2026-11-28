# T2914R — Fact-check nội dung mới của T2914

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2914 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- **devops-222**: Sửa ví dụ code khóa cache — dùng `srcDir.relativize(p).toString()` (đường dẫn tương đối) thay vì `p.getFileName()` để tránh collision khi trùng tên file ở thư mục khác; thêm `StandardCharsets.UTF_8` cho `getBytes()`.
- **devops-223**: Sửa kỹ thuật debug JVM trên distroless: busybox KHÔNG có `jcmd`/`jfr`; phải dùng ephemeral container có JDK (ví dụ `eclipse-temurin:21-jdk`) để chạy `jcmd`, hoặc bật JMX remote port. Cập nhật YAML: image `gcr.io/distroless/java21`, thêm volume `emptyDir` cho `/var/jfr` có `sizeLimit`. Cập nhật Pitfall, ví dụ đời thực, trả lời phỏng vấn cho khớp.
- **devops-224**: Sửa thuật ngữ burn-rate: phân biệt rõ **lag** (queue depth, leading indicator) và **latency p99** (SLO trực tiếp). Burn-rate áp dụng trên **error budget của SLO latency/freshness**, không phải trên lag. SLO consumer: `latency p99 ≤ 5 phút`; SLO batch: `freshness ≤ 30 phút`. Fast burn 1h/2%/5m, slow burn 6h/5%/30m. Cập nhật sequence diagram, text block, ví dụ đời thực, trả lời phỏng vấn.
- `node scripts/validate.js q-devops.js` → OK — không có lỗi.
