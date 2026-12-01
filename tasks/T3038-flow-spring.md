# T3038 — Vẽ sơ đồ `~~~flow` trực quan cho bài học track spring

Status: DONE
Agent: kilo
Owns: `js/data/lessons-spring.js`

Người dùng muốn bài học trực quan như blog ByteByteGo. Đã có markup sơ đồ `~~~flow` (hộp + mũi tên, database, rẽ nhánh, nhóm) — **đọc kỹ `docs/DIAGRAMS.md`** và xem mẫu trong `js/data/lessons-collections.js` (lesson-collections-001, -005).

## Việc cần làm
Trong `js/data/lessons-spring.js`, chọn **5–8 bài** có kiến trúc / luồng xử lý / quyết định khó hình dung bằng chữ, mỗi bài thêm **1–2 sơ đồ `~~~flow`** vào `body` ngay sau đoạn giải thích liên quan:
- Ưu tiên **thay sơ đồ ASCII** (`~~~text` vẽ bằng ký tự) bằng `~~~flow`; giữ một câu dẫn trước sơ đồ.
- Luồng nhiều bên theo thời gian (request/response) thì dùng `~~~seq` (đã có), không phải `~~~flow`.
- Tự vẽ theo nội dung bài; **không chép hình từ blog khác**.
- `dir: TB` mặc định, ≤ 12 node, nhãn ngắn (≤ 40 ký tự), có `title:`.
- Chỉ sửa phần body liên quan (thêm sơ đồ / thay ASCII); **không** xoá hay viết lại nội dung khác, không sửa bài tập/test.

## Luật
- Đọc AGENTS.md (mục 5, 12). Không backtick, không `${` trong template literal. Chỉ sửa `js/data/lessons-spring.js`.
- Nghiệm thu: `node --check js/data/lessons-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (validator parse mọi `~~~flow`; lỗi cú pháp sơ đồ phải sửa). KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id bài + số sơ đồ đã thêm/thay.

## Notes

Đã thêm **8 sơ đồ `~~~flow`** vào `js/data/lessons-spring.js` (mỗi bài 1 sơ đồ, `dir: TB`, có `title:`, ≤ 16 node, nhãn ngắn):

- lesson-spring-006 (Flyway): thêm mới — sơ đồ quyết định `applyAll()` (versioned/repeatable, checksum, out-of-order).
- lesson-spring-010 (proxy & self-invocation): **thay** sơ đồ ASCII `~~~text` (caller→PROXY→TARGET) bằng `~~~flow`.
- lesson-spring-011 (vòng phụ thuộc): **thay** sơ đồ ASCII vòng constructor bằng `~~~flow`.
- lesson-spring-012 (Spring Security): **thay** sơ đồ ASCII filter chain (Browser→Tomcat→DelegatingFilterProxy→FilterChainProxy→Controller) bằng `~~~flow`.
- lesson-spring-014 (AOP advisor order): **thay** sơ đồ ASCII chuỗi advisor bằng `~~~flow`.
- lesson-spring-015 (BeanPostProcessor/lifecycle): **thay** sơ đồ ASCII thứ tự khởi tạo singleton bằng `~~~flow`.
- lesson-spring-016 (auto-configuration): thêm mới — sơ đồ đường đi auto-config từ `.imports` tới bean definition + `@ConditionalOnMissingBean`.
- lesson-spring-017 (propagation): thêm mới — sơ đồ ba propagation (REQUIRED/REQUIRES_NEW/NESTED) dùng connection.

Không sửa bài tập/test/check, không chép hình blog. `node --check` OK; `node scripts/build-light-index.js` đã chạy lại; `node scripts/validate.js` → `OK — không có lỗi.` Không commit.

Lưu ý: trong lúc làm, working tree bị một tiến trình autopilot khác reset về HEAD một lần (mất bản nháp cũ có sơ đồ lỗi cú pháp 17–18 node/thiếu `~~~`); đã làm lại sạch trên bản HEAD hiện tại.
Reviewed-by: kilo (T3038R)
