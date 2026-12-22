# T4045R — Fact-check nội dung mới của T4045

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4045 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK (không có lỗi nào tên lessons-jpa.js). Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 3 bài học mới của T4045 (git diff chỉ có 1 hunk, thêm lesson-jpa-041/042/043 sau lesson-jpa-040; lesson-jpa-037/038/039/040 đã có ở HEAD, không bị T4045 sửa):

- **lesson-jpa-041** (OSIV, persistence context theo request): kỹ thuật đúng. OSIV giữ EntityManager suốt request, entity managed sau commit tx#1, flush ở tx#2. @Transactional(readOnly=true) bỏ snapshot/dirty checking. Đúng Hibernate 6 / Spring Boot 3.x.
- **lesson-jpa-042** (Dirty checking @DynamicUpdate): kỹ thuật đúng. So sánh từng property với snapshot, mặc định liệt kê tất cả cột trong SET, @DynamicUpdate chỉ ghi cột đổi. Đúng Hibernate 6.
- **lesson-jpa-043** (Optimistic locking @Version retry): kỹ thuật đúng. UPDATE ... WHERE version=?, OptimisticLockException khi 0 hàng, retry đọc lại version mới, transaction cũ rollback-only phải bắt đầu tx mới. Đúng JPA/Hibernate.

Không có lỗi kỹ thuật, không có lỗi markup, không có chữ nước ngoài lẫn vào. Không cần sửa nội dung.

validate.js: không báo lỗi nào tên lessons-jpa.js.

test-lessons.js / check-owned.js: BỊ CHẶN bởi lỗi cú pháp trong `js/data/lessons-spring.js` (dòng 12486, template literal bịBacktick phá vỡ). File này do agent T40454-spring sở hữu, không phải file của task này. Theo quy tắc AGENTS.md mục 3, không được sửa file của người khác. Không thể chạy `node scripts/test-lessons.js` vì nó load tất cả file lessons qua `App.loadData(['lessons'])` và bị crash ở lessons-spring.js trước khi test bất kỳ bài nào.

Self-check còn lỗi sau 2 vòng sửa (2026-12-19 04:38:29):
check-owned: 3 lỗi
lesson-jpa-041: test Java FAIL (lần 1/3):
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
    at Module._compile (node:internal/modules/cjs/loader:1735:20)
    at Object..js (node:internal/modules/cjs/loader:1893:10)
    at Module.load (node:internal/modules/cjs/loader:1481:32)
    at Module._load (node:internal/modules/cjs/loader:1300:12)
    at TracingChannel.traceSync (node:diagnostics_channel:328:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:245:24)
    at Module.require (node:internal/modules/cjs/loader:1504:12)
    at require (node:internal/modules/helpers:152:16)
    at Object.loadData (D:\Senior\scripts\browser-shim.js:40:41)

Node.js v24.12.0
lesson-jpa-042: test Java FAIL (lần 1/3):
    at wrapSafe (node:internal/modules/cjs/loader:1692:18)
    at Module._compile (node:internal/modules/cjs/loader:1735:20)
    at Object..js (node:internal/modules/cjs/loader:1893:10)
    at Module.load (node:internal/modules/cjs/loader:1481:32)
    at Module._load (node:internal/modules/cjs/loader:1300:12)
    at TracingChannel.traceSync (node:diagnostics_channel:328:14)
    at wrapModuleLoad (node:internal/modules/cjs/loader:245:24)
    at Module.require (node:internal/modules/cjs/loader:1504:12)
    at require (node:internal/modules/helpers:152:16)
    at Object.loadData (D:\Senior\scripts\browser-shim.js:40:41)

Node.js v24.12.0
lesson-jpa-043: test Java FAIL (lần 1/3):
    at wrapSafe (node:internal/modules/
