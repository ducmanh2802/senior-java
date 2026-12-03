# T3064R — Fact-check nội dung mới của T3064

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3064 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 câu hỏi mới (jvm-098, jvm-099, jvm-100):

**jvm-098 (CDS/AOT cache JDK 24/25):**
- Sửa "JDK 25" → "JDK 21/24" và "JDK 25 sắp tới" vì JDK 25 chưa phát hành (hiện tại JDK 21 LTS, JDK 24 mới nhất)
- Sửa nhầm lẫn giữa Spring AOT (cho native image) và CDS: dòng "Spring AOT + CDS: cấu hình profile bị đóng băng theo bản AOT" → làm rõ "Spring AOT (native) + CDS: là hai cơ chế khác nhau; Spring AOT đóng băng profile lúc build native image, CDS thì không"
- Cập nhật tham chiếu JEP 514/515 ghi rõ "JDK 25 sắp tới"
- Ví dụ đời thực: pod dùng JDK 24 thay vì JDK 25, AOT cache dùng flag JDK 24 `{{-XX:AOTMode=record/create}}`

**jvm-099 (Spring AOT / GraalVM native image):**
- Sửa `TypeHintPredicate` → `HintsPredicates` (API đúng của Spring Framework 6.x cho RuntimeHints)

**jvm-100 (So sánh JIT+CDS, CRaC, Native image):**
- Sửa "JEP 483, 514, 515" → "JEP 483, JEP 514/515 cho JDK 25 sắp tới"
- Follow-up question: "CDS archive tạo trên JDK 21 có chạy được trên JDK 25 không?" → "CDS archive tạo trên JDK 21 có chạy được trên JDK 24 không?" (JDK 25 chưa phát hành)

Tất cả sửa lỗi kỹ thuật sai (version, API, cơ chế), không thay đổi văn phong/độ dài/bố cục.
