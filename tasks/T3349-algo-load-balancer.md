# T3349 — Thuật toán: 3 bài Load Balancer (phỏng vấn CTO One Mount)

Status: DONE
Agent: kilo
Owns: `js/data/algo.js`

Review cộng đồng 12/2026: CTO One Mount yêu cầu ứng viên Senior "viết thuật toán load balancer", đề chỉ một câu, ứng viên phải tự chốt yêu cầu. Thêm **3 bài** vào `js/data/algo.js` theo AGENTS.md mục 4 (ALGOS) + mục 9 (`starter`, `tests`, xem `tasks/T18-algo-tests.md`), id nối tiếp lớn nhất (hiện `algo-168`), `pattern: 'Load Balancing'`. Đọc 2–3 bài có `tests` gần cuối file làm mẫu.

1. **Round Robin + Least Connections thread-safe** (medium): class `LoadBalancer` với `add(server)`, `remove(server)`, `markDown/markUp`, `next()` bỏ qua server chết, `acquire()/release(server)` cho least-connections. Test: thứ tự chia đều, bỏ server down, ném lỗi khi không còn server, nhiều thread gọi `next()` (ExecutorService + CountDownLatch, đếm tổng phải đúng, không phụ thuộc lập lịch).
2. **Smooth Weighted Round Robin** (medium, thuật toán của nginx): trọng số a=5, b=1, c=1 cho chuỗi a a b a c a a (không dồn cục a a a a a b c). Test chuỗi chính xác, tỉ lệ sau 7000 lượt, đổi trọng số.
3. **Consistent Hashing có virtual node** (hard): `ConsistentHash(int replicas)` dùng `TreeMap` + hàm hash xác định (tự viết, ví dụ FNV-1a, không dùng `String.hashCode` thuần), `addNode/removeNode/getNode(key)`. Test: cùng key luôn về cùng node, xoá 1 node trong 4 thì chỉ key của node đó đổi chỗ (tỉ lệ key di chuyển < 40%), độ lệch phân bố với 100 virtual node.

Mỗi bài: `prompt` có phần **"### Câu hỏi nên chốt với interviewer"** (thuật toán nào, có trọng số, sticky session, health check, đa luồng), ví dụ (~~~text), ràng buộc; `hints` ≥ 3 tăng dần; `solution` có ### Ý tưởng, code Java có comment, so sánh các strategy (bảng: RR / weighted / least-conn / random two-choices / IP hash / consistent hash, khi nào dùng), ### Lưu ý khi phỏng vấn, kết `> Senior tip:` (nginx, Envoy, Spring Cloud LoadBalancer, Kafka partitioner liên hệ thực tế). `follow` 2–3 câu.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/algo.js`; `node scripts/test-algos.js` (3 bài mới pass; starter không pass); `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.
Reviewed-by: verify-only (code/UI task)
