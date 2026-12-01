# T3041 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track devops

Status: DONE
Agent: kilo
Owns: `js/data/lessons-devops.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-devops.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-devops.js`.
- Nghiệm thu: `node --check js/data/lessons-devops.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes
- 8 bài trong `js/data/lessons-devops.js`, mỗi bài 1 sơ đồ `~~~flow` trong `body` (sau đoạn giải thích liên quan), không sao lưu exercises/tests:
  1. lesson-devops-001: bộ nhớ container phân bổ cho JVM (heap/metaspace/code cache/thread stack/direct buffer/native GC)
  2. lesson-devops-002: THẾ state machine graceful shutdown (STARTING→READY→DRAINING) thay `~~~text` ASCII
  3. lesson-devops-003: canary routing theo hash ổn định của userId
  4. lesson-devops-004: Adapter phân loại lỗi FINAL/RETRY và quyết định retry (backoff + jitter)
  5. lesson-devops-006: THẾ dòng thời gian tắt Pod (Terminating→preStop→SIGTERM→drain→SIGKILL) thay `~~~text` ASCII
  6. lesson-devops-007: THẾ circuit breaker (CLOSED→OPEN→HALF_OPEN) thay `~~~text` ASCII
  7. lesson-devops-014: trạng thái alert Prometheus (inactive→pending→firing→resolved)
  8. lesson-devops-017: PVC tìm PV, bind và dynamic provisioning
- Mọi sơ đồ: `dir: TB`, ≤ 9 node, nhãn ≤ 40 ký tự, có `title`, không backtick/`${` trong template literal.
- `node --check js/data/lessons-devops.js` → OK; `node scripts/build-light-index.js` → OK; `node scripts/validate.js` → không lỗi trong `lessons-devops.js` (các LỖI còn lại trong `lessons-concurrency.js`/`lessons-spring.js` là file khác, không sở hữu, không sửa).
Reviewed-by: kilo (T3041R)
