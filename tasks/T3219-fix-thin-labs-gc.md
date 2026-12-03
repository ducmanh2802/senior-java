# T3219 — Làm dày artifact các lab mỏng trong labs-gc.js

Status: DONE
Agent: kilo
Owns: `js/data/labs-gc.js`

Các lab dưới đây có tổng artifact < 600 ký tự hoặc chỉ 1 artifact (docs/AUDIT.md mục 18). Với mỗi id: **làm giàu artifact hiện có** (đủ dòng để người học tự tìm ra nguyên nhân, thường 30–150 dòng) và **thêm ít nhất 1 artifact thứ hai** khác loại (ví dụ log Spring Boot + jstack, GC log + jcmd/metric, EXPLAIN ANALYZE + pg_stat_activity/pg_locks, metric dạng text + kubectl describe). Artifact phải giống THẬT (đúng định dạng jstack / GC log JDK 17+ / EXPLAIN PostgreSQL / log Spring Boot) và **tự nhất quán**: tên thread, lock id `<0x...>`, timestamp, số liệu khớp nhau và khớp `scenario` + `answer`. Cập nhật `### Dẫn chứng` trong `answer` để trích đúng dòng của artifact mới. Không đổi id, category, level; artifact cũ được viết lại cho đầy đủ hơn chứ không bỏ. Nội dung không dấu (nếu có) thì thêm dấu.

- lab-gc-020: 1 artifact, tổng 1473 ký tự — "Metaspace OOM do tạo Dynamic Proxy cho từng API Path"
- lab-gc-026: 1 artifact, tổng 1216 ký tự — "Full GC (Ergonomics) 4.2 giây trên heap 24 GB dùng Parallel GC"
- lab-gc-036: 1 artifact, tổng 226 ký tự — "Parallel GC pause 4.2 giây trên heap 24 GB"
- lab-gc-037: 2 artifact, tổng 518 ký tự — "Allocation rate cao do ghép chuỗi log"

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ sửa các id được liệt kê (không đổi id, không xoá mục)**; không sửa mục khác, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nên sửa bằng `node scripts/qtool.js show <file> <id>` rồi `node scripts/qtool.js apply <patch.qt>` (chèn mục / thay chính xác, có khoá file và tự kiểm tra chỉ id được phép thay đổi). File patch đặt trong `.tmp/`.
- Danh sách lấy từ commit HEAD lúc tạo task; id nào kiểm tra thấy đã đạt chuẩn (báo nhầm hoặc đã có người sửa) thì bỏ qua và ghi vào Notes.

## Nghiệm thu
`node --check js/data/labs-gc.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã sửa (và id bỏ qua vì báo nhầm, nếu có).

## Notes

- lab-gc-020, lab-gc-026, lab-gc-036: artifact đã đủ chuẩn trong working tree (mỗi id 2 artifact khác loại, tổng >> 600 ký tự, tự nhất quán, answer đã có ### Dẫn chứng trích đúng artifact) → giữ nguyên, không làm thêm.
- lab-gc-036: sửa 'điều erwart' (từ Đức) → 'điều dự kiến'; xóa ký tự Trung Quốc 'chạy vào日午朝,' → 'chạy vào buổi tối,' trong scenario.
- lab-gc-026: cập nhật rubric Dẫn chứng (164M->158M không còn khớp GC log đã viết lại) thành 2100M->1850M(24576M) và 2100M->1800M(24576M).
- lab-gc-037: viết lại câu trả lời chi tiết (~3500 ký tự, tiếng Việt có dấu đầy đủ): **Tóm tắt**, ### Nguyên nhân gốc (cái gì → vì sao cần → hoạt động → ví dụ số → lỗi hay gặp → trả lời phỏng vấn), ### Dẫn chứng trong artifact trích đúng dòng gc-young-300ms.log / jfr-allocation.txt / OrderService.java, ### Cách sửa (placeholder {} + isDebugEnabled), ### Phòng ngừa và alert, > Senior tip. Mở rộng questions (3), hints (3), rubric (3).
- Khắc phục nhất quán artifact lab-gc-037: timestamp GC log (300.300s→0.300s … 1800000.000s→1800.000s), 'Tom gom'→'Tóm gom', 'frame dau'→'frame đầu', comment OrderService.java thêm dấu.
- Không đổi id, category, level của bất kỳ id nào; không xoá artifact cũ; không sửa file khác.
- node --check js/data/labs-gc.js: OK. node scripts/build-light-index.js: OK. node scripts/validate.js: không báo lỗi liên quan labs-gc.js (các LỖI còn lại nằm trong lessons-*.js do tác khác sở hữu, không thuộc task này).
Reviewed-by: kilo (T3219R)
