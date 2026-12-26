# T4718 — 4 câu hỏi networking/Linux nâng cao vào q-osnet.js

Status: DONE
Agent: kilo
Owns: `js/data/q-osnet.js`

Thêm **4 câu hỏi mới** (topic `osnet`) vào `js/data/q-osnet.js`. Id `osnet-NNN` nối tiếp số lớn nhất hiện có; đọc 55 câu hiện có để không trùng.

Góc nội dung: (1) QUIC/HTTP/3: UDP, stream độc lập, 0-RTT và rủi ro replay, connection migration so với HTTP/2 HOL; (2) cgroup v2 & container: CPU throttling, memory pressure/PSI, OOM kill vs JVM heap; (3) TLS 1.3: session resumption/ticket, 0-RTT, mTLS và xoay chứng chỉ; (4) Linux networking trong container/Kubernetes: veth, conntrack table đầy, kube-proxy iptables/IPVS. Level: 3 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-osnet.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4718-auto-q-osnet-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Đã thêm 4 câu topic osnet (3 senior, 1 lead) vào js/data/q-osnet.js: osnet-056 QUIC/HTTP3, osnet-057 cgroup v2/JVM, osnet-058 TLS 1.3, osnet-059 Linux container/K8s networking. Id nối tiếp osnet-055. check-owned: OK. validate.js vẫn báo lỗi trước từ các file không sở hữu (q-concurrency-jvm.js cú pháp, bugs.js/lessons-*.js related, index cũ) — không sửa vì ngoài quyền sở hữu task.

