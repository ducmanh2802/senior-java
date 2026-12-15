# T3820R — Fact-check nội dung mới của T3820

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3820 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 2 lab mới (`lab-gc-064`, `lab-gc-065`) so với HEAD và sửa trực tiếp các lỗi kỹ thuật sau trong `js/data/labs-gc.js` (không sửa nội dung ở HEAD, không thêm/xoá mục, không đổi văn phong):

**lab-gc-064:**
- Số học dung lượng sai: 512 file × 3 MB là tổng dữ liệu tuyệt đối, còn phần tăng so với ngày đầu (đã có 48 file) phải là (512−48) × 3 MB ≈ 1392 MB, xấp xỉ mức tăng heap sau GC 1530 MB — trước đó answer/rubric ghi "đúng bằng 1530 MB". Trần cache 100 MB cho tối đa ~33 file/33 region, không phải 25.
- Câu "Full GC không di chuyển humongous" và nguyên nhân "không còn đủ dãy region liên tiếp trống" bịa/sai thang: file 3 MB chỉ cần 1 region 4 MB mà heap còn trống ~2,6 GB; đã sửa thành cơ chế thu hồi nguyên khối + cấp phát dồn dập chạm trần (đúng như GC log: heap nhảy 3,5 GB → 6,1 GB trong vài giây).
- Bỏ chi tiết vô căn cứ "tăng đúng 12 bằng số file sinh trong đợt đó" (artifact không nêu số file của đợt).
- Artifact GC log: uptime lệch ~10,4 giờ so với timestamp → tính lại theo thời điểm khởi động 08/01.
- Code mẫu trong answer: `Files.newInputStream(...)` không đóng → đóng bằng try-with-resources trong lambda của `StreamingResponseBody`.
- Chữ lạ: "pytest/Cacher" → "pattern/cache"; cụm "chỉ khác cause" → bỏ.

**lab-gc-065 (lỗi cơ chế nghiêm trọng nhất — nói ngược):**
- Cơ chế DevTools/RestartClassLoader bị tả ngược: DevTools **không** giữ mọi RestartClassLoader cũ trong registry. Mỗi lần restart nó tạo loader mới nạp class của phiên bản mới và **bỏ loader cũ**; class chỉ unload khi loader đã định nghĩa chúng unreachable. Việc 7 loader cùng tồn tại là classloader leak (thread chưa dừng/static/ThreadLocal giữ loader cũ), cùng cơ chế với các lab hot-redeploy ở HEAD. Đã sửa title, scenario, glossary, hints, toàn bộ answer (nguyên nhân gốc, dẫn chứng, cách sửa, phòng ngừa, Senior tip) và rubric cho khớp.
- Bỏ các lời khuyên sai: `spring-boot.run.fork=false` không tránh việc tạo loader mới mỗi restart (fork chỉ chọn tiến trình chạy app); "hạ MaxMetaspaceSize" là ngược (chỉ làm OOM sớm hơn); "restart mỏng/phiên bản chạy 1" vô nghĩa.
- Số liệu/timeline tự mâu thuẫn: narrative cũ nói 5 ngày, Full GC mỗi 20 phút, Metaspace 60→90→140→220→255M "gần cận MaxMetaspaceSize 256m", trong khi artifact là 1 ngày (05/01), Full GC mỗi ~2 giờ, mức dùng 60→100→150→200→220M. Đã sửa narrative/answer/rubric theo artifact, phân biệt rõ used vs committed (`100M->100M(140M)` không phải "tăng lên 140M"; 256M là committed chứ không chứng minh được MaxMetaspaceSize=256m), sửa mốc PermGen→Metaspace từ JDK 8 (không phải "với Java 17") và bản chất threshold động nằm dưới MaxMetaspaceSize.
- Artifact GC log: uptime sai lũy tiến (timestamp cách nhau 2 giờ nhưng uptime chỉ tăng 2880s) → tính lại đúng theo mốc khởi động.
- Artifact `VM.classloader_stats`: parent `GroovyClassLoader` vô căn cứ (app không dùng Groovy; copy từ lab khác), mỗi loader chỉ 8–16 class với ChunkSz 16 KB không thể giải thích Metaspace tăng ~160 MB, dòng Total sai định dạng → viết lại: 7 RestartClassLoader (~2.800 class mỗi loader) cùng parent `LaunchedClassLoader`, tổng Classes/ChunkSz/BlockSz khớp phép cộng từng dòng.
- Artifact properties: hai dòng `spring.devtools.restart.enabled=true` và `=false` trùng khóa trong cùng một file → comment hoá dòng của profile prod. Metric `jvm_metaspace_used_bytes` không chuẩn → `jvm_memory_used_bytes` (nhãn id Metaspace).

Kiểm tra: `node --check js/data/labs-gc.js` OK; `node scripts/check-owned.js tasks/T3820R-review.md` → `check-owned: OK`. `node scripts/validate.js` vẫn báo 4 lỗi nhưng đều có sẵn từ trước khi sửa và không thuộc file sở hữu (danh sách y hệt trước/sau khi sửa): `lab-sql-100` trong `labs-sql-2.js` (3 lỗi inline code chứa `{ }`) và `index-light.js` cũ do các thay đổi chưa commit khác trên worktree. Diff của `labs-gc.js` chỉ nằm từ cuối file (phần lab mới), không đụng nội dung HEAD.
