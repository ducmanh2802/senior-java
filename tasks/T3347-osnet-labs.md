# T3347 — OS & Networking: 2 debug lab incident

Status: DONE
Agent: kilo
Owns: `js/data/labs-incident.js`

Topic mới `osnet` (OS & Networking cho backend, người dùng yêu cầu 12/2026). File đã tạo sẵn, rỗng hoặc có câu của task trước.

Thêm **2 debug lab** `category: 'incident'` vào `js/data/labs-incident.js` theo AGENTS.md mục 10 (id `lab-incident-NNN` nối tiếp lớn nhất). Artifact giống thật, tự nhất quán:
1. Service Java gọi API đối tác bằng HTTP client tạo mới mỗi request, giờ cao điểm lỗi `java.net.BindException: Cannot assign requested address` / `connect timed out`: artifact output `ss -s`, `ss -tan state time-wait | wc -l`, `sysctl net.ipv4.ip_local_port_range`, log ứng dụng, đoạn code. Đáp án: cạn ephemeral port do TIME_WAIT, sửa bằng pool keep-alive dùng chung.
2. Pod Java bị restart liên tục `OOMKilled` (exit 137) dù heap chỉ dùng 60%: artifact `kubectl describe pod`, `dmesg` oom-kill line, `jcmd <pid> VM.native_memory summary`, cấu hình `-Xmx` + limit. Đáp án: RSS = heap + metaspace + thread stack + direct buffer vượt limit; sửa bằng `MaxRAMPercentage`, giới hạn direct memory, giảm thread.
Đọc các lab đã có để không trùng; nếu trùng thì chọn góc gần nhất chưa có (ví dụ: "Too many open files", conntrack đầy).

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-incident.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm 2 lab incident mới (góc nhìn khác vì 2 chủ đề yêu cầu đã tồn tại sẵn):
- `lab-incident-056`: Too many open files - FD leak do TikaInputStream không đóng FileInputStream, file unlink nhưng FD còn mở (deleted), chạm ulimit -n=1024
- `lab-incident-057`: conntrack table đầy - Kubernetes Service DNAT flood, client không pooling/keep-alive, nf_conntrack_tcp_timeout_established=5 ngày, sysctl + HTTP client pooling fix
