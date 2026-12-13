# T3439R — Fact-check nội dung mới của T3439

Status: DONE
Agent: opencode
Owns: `js/data/lessons-jpa.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3439 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- `lesson-jpa-035`: (1) Sửa tiêu đề mục "Detach, clear và Folow" (chữ nước ngoài/sai chính tả) thành "Detach, clear và đóng session". (2) "Ví dụ đời thực" viết `em.merge(dto)`/`persist(dto)` — merge nhận entity chứ không nhận DTO; đổi thành `em.merge(entity)`/`persist(entity)` và ghi rõ ném `EntityExistsException` khi id đã có. Phần còn lại (identity map, find trả cùng instance trong một session, merge trả bản managed và không sửa input, clear/detach, claim EntityExistsException khớp đặc tả Jakarta Persistence) đúng, không sửa.
- `lesson-jpa-036`: Sửa cơ chế `@OptimisticLocking(DIRTY)` bị mô tả ngược/sai theo tài liệu Hibernate 6 (OptimisticLockType):
  1. Nhầm tên cơ chế mặc định: đổi mọi chỗ gọi `@Version` mặc định là "(ALL)"/"Mặc định: ALL" thành kiểu **VERSION** (ALL là chiến lược riêng: đưa mọi property vào WHERE). Áp dụng ở tóm tắt, tiêu đề mục, "Khi nào dùng", ví dụ đời thực, trả lời mẫu, mục chi tiết mở rộng.
  2. Ví dụ SQL của DIRTY bịa `SET ..., version=v+1 WHERE ... AND version=v AND stock=?` và "version v+2": DIRTY là cơ chế **versionless** — không dùng/không tăng @Version, WHERE chỉ chứa id + giá trị gốc của field đã sửa. Viết lại đoạn này và không kết hợp được với @Version trên cùng entity.
  3. Claim "phải bật bytecode enhancement nếu không fallback ALL" (xuất hiện 3 chỗ: đoạn Yêu cầu, Senior tip, mục Lỗi hay gặp + bản lặp ở mục Chi tiết) là sai: dirty checking so snapshot chạy mặc định, enhancement chỉ là tối ưu tùy chọn. Thay bằng yêu cầu đúng: bắt buộc kèm `@DynamicUpdate` khi dùng DIRTY/ALL.
  4. `@OptimisticLock(excluded=true)`: bổ sung đúng semantics theo javadoc Hibernate — field excluded không tham gia kiểm tra ALL/DIRTY và thay đổi của riêng nó không làm tăng @Version (trước đây chỉ nói "không thêm vào WHERE version").
  5. Mục "Lỗi hay gặp": bullet `@DynamicUpdate` viết sai cơ chế ("UPDATE vẫn chứa tất cả cột...") — thay bằng lỗi quên `@DynamicUpdate` (báo lỗi mapping) và lỗi dùng DIRTY/ALL kèm @Version. Sửa cả bản lặp trong mục "Chi tiết".
  6. `check` câu 1: explain "chỉ thêm điều kiện version cho property đã đổi" → versionless, đưa giá trị gốc của property đã đổi vào WHERE; câu 2 bổ sung excluded không làm tăng @Version.
- Không sửa văn phong/độ dài/bố cục, không thêm/xoá mục, không đụng nội dung ở HEAD; code bài tập không đổi (reference vẫn pass test).
- Kiểm chứng: `node scripts/validate.js` → OK (còn cảnh báo cũ: đáp án ngắn ở q-java/q-banking, bài chưa vào PATH, `related-index.js`/`search-index.js` đã cũ — các file index này không thuộc task này, integrator chạy `node scripts/build-related-index.js` và `node scripts/build-search-index.js` khi tích hợp). `node scripts/test-lessons.js` → OK 609/609 (chỉ sửa text trong body/explain, code bài tập không đổi nên kết quả cache vẫn hợp lệ); `node --check js/data/lessons-jpa.js` OK. Lưu ý: ở lần chạy validate cuối, worktree chung xuất hiện lỗi trùng id `jpa-019/020/021` trong `js/data/q-spring-data.js` (file của task khác đang sửa dở, tổng số câu hỏi tăng 3277→3280 trong lúc làm) — không liên quan thay đổi này, `lessons-jpa.js` không có lỗi nào; lần chạy validate ngay sau khi sửa xong in `OK — không có lỗi.`
