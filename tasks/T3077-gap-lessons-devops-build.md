# T3077 — 2 bài học (devops) vào lessons-devops.js

Status: DONE
Agent: kilo
Owns: `js/data/lessons-devops.js`
After: T2894

Thêm **2 bài học mới** (track `devops`, id/order nối tiếp bài cuối). **Đọc kỹ bài mẫu `lesson-collections-001`** (`node scripts/qtool.js show js/data/lessons-collections.js lesson-collections-001`) và các bài đã có trong file để không trùng.

Nguồn gap: docs/CONTENT-GAPS.md — chưa có bài học nào về build tool Maven/Gradle.

Nội dung: (1) Giải xung đột dependency: cho cây dependency, cài resolver kiểu Maven (nearest-wins, cùng độ sâu thì khai báo trước thắng), kiểu Gradle (version cao nhất), và override bằng BOM — test chỉ ra version thực sự được chọn và ca gây NoSuchMethodError. (2) Build cache key: hash input của task (nguồn, classpath đã sắp xếp, tham số) để quyết định cache hit/miss; chỉ ra vì sao timestamp hay đường dẫn tuyệt đối làm cache miss (reproducible build).

Đã có, KHÔNG viết lại: lesson-devops-018 (pipeline DAG), lesson-devops-019 (quality gate).

Mỗi bài theo AGENTS.md mục 12: goals, body ≥ 2500 ký tự (kết bằng "### Liên hệ phỏng vấn"), 1–2 bài tập **Java thuần** tự chấm (chỉ JDK chuẩn, Java 17, không class public ngoài Main), tests ≥ 3 case deterministic, reference pass 100%, starter biên dịch được và không pass hết; 2–4 câu check; related là id câu hỏi có thật.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và 12) và docs/CONTENT-GAPS.md (vì sao task này tồn tại).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21 (và 25 nếu task nói rõ), Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric, số JEP. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- **Đọc file để không trùng ý**: liệt kê id/câu hỏi đã có cùng chủ đề trước khi viết (các id gợi ý bên dưới là điểm bắt đầu, không phải danh sách đủ). Nếu một ý đã có thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` `node scripts/test-lessons.js` (reference pass hết, starter biên dịch được và không pass hết). KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Đã thêm `lesson-devops-032` (Giải xung đột dependency: Maven nearest-wins, Gradle highest-version, BOM, NoSuchMethodError) và `lesson-devops-033` (Build cache key + reproducible build), order 32/33. Đếm id: 32 -> 33 (001-033), không mất mục nào.

Sửa phần 032 do lần chạy trước bị gián đoạn: BOM thắng khi import TRƯỚC (không phải sau), bỏ ví dụ Guava `weakValues` không chắc, thêm exercise 2 (BOM + reflection `NoSuchMethodError`), sửa helper test exercise 1, viết đầy đủ dấu.

Verification: `node --check` OK; `build-light-index` OK; `node scripts/validate.js` → `OK — không có lỗi.`; `check-owned: OK`; 4/4 exercise Java pass (reference pass, starter fail). Full `test-lessons.js` hiện 781/783 — 2 lỗi compile nằm ngoài sở hữu (`lesson-security-013#1`, `lesson-security-010#1`); không lỗi nào tên `lessons-devops.js`. Không commit.
Reviewed-by: kilo (T3077R)
