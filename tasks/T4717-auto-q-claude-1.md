# T4717 — 4 câu hỏi vận hành AI coding agent vào q-claude.js

Status: DONE
Agent: kilo
Owns: `js/data/q-claude.js`

Thêm **4 câu hỏi mới** (topic `claude`) vào `js/data/q-claude.js`. Id `claude-NNN` nối tiếp số lớn nhất hiện có; đọc 48 câu hiện có để không trùng (đã có tool use, prompt caching, MCP cơ bản, Claude Code, eval, bảo mật).

Góc nội dung: (1) context engineering: context rot, compaction, handoff note, chọn tài liệu/file đưa vào context; (2) quyền và sandbox cho coding agent: least privilege, approval cho side effect, audit log, chạy trên CI; (3) đánh giá thay đổi do agent tạo: test/diff/provenance, rollback, review checklist; (4) nhiều agent/worker song song: phân chia file ownership, tránh xung đột ghi đè, tổng hợp kết quả. Level: 1 mid, 2 senior, 1 lead.

Mỗi câu theo AGENTS.md mục 4 và 6: **Tóm tắt:** → cơ chế bên trong từng bước và VÌ SAO → code Java/SQL ngắn (≤ 30 dòng) có comment hoặc ~~~seq/~~~flow cho luồng nhiều bên → bảng trade-off / khi nào dùng → pitfall production → `### Ví dụ đời thực` có số liệu → `### Trả lời mẫu khi phỏng vấn` dài 150–220 từ (giọng nói tự nhiên của ứng viên Senior) → `> Senior tip:`; follow 2–3 câu. Level đa dạng theo yêu cầu từng task.

## Luật
- Đọc AGENTS.md trước (mục 4–6, 9, 10, 12, 16 tuỳ loại nội dung). **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**; không lẫn chữ Trung/Nhật/Hàn.
- Trong nội dung đưa vào js/data: **không** dùng dấu huyền (backtick), **không** dùng chuỗi nội suy đô-la-mở-ngoặc của template literal; chỉ dùng markup AGENTS.md mục 5 (**đậm**, {{code}}, ###, bảng, ~~~java/sql/yaml/json/seq/flow).
- **Chỉ THÊM** nội dung mới vào đúng file Owns; không sửa mục đã có, không sửa file khác, không commit, không chạy git, không mở trình duyệt, không npm install.
- Trước khi viết: đọc nhanh nội dung hiện có của file/chủ đề để **không trùng ý** (qtool list/show, grep id + tiêu đề). Nếu ý được giao đã có, chọn góc gần nhất chưa có và ghi Notes.
- Kiến thức phải ĐÚNG: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa API/flag/giá trị mặc định/số liệu; không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm chuẩn bị phỏng vấn Senior/Lead: giải thích từ gốc, từng bước, VÌ SAO, ví dụ cụ thể có số liệu khớp nhau.

## Nghiệm thu
`node --check js/data/q-claude.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4717-auto-q-claude-1.md` → `check-owned: OK`. KHÔNG commit.

Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi rõ id/nội dung đã thêm và các quyết định thay thế nếu có. KHÔNG commit.

## Notes
Đã thêm 4 câu: claude-049 (mid, context engineering), claude-050 (senior, sandbox/least privilege), claude-051 (senior, đánh giá thay đổi), claude-052 (lead, multi-agent parallel). Trùng id claude-049..052 đã được sửa: giữ duy nhất mỗi id 1 lần. node --check OK, build-light-index OK, validate OK.
