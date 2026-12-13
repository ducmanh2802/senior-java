# T3581 — 4 bài refactor clean code (kata) clean-002..005 vào js/data/clean.js

Status: DONE
Agent: (free)
Owns: `js/data/clean.js`

## Việc cần làm
Đọc AGENTS.md **mục 18** và bài mẫu `clean-001` trong `js/data/clean.js` (đọc kỹ cả starter, tests, reference, explain). Thêm **4 kata** `clean-002`..`clean-005`, mỗi bài một nhóm smell khác nhau, bối cảnh công ty hư cấu:
1. `clean-002` (mid): method 60+ dòng làm 4 việc (validate, tính tiền, lưu, gửi mail) → extract method + đặt tên. smells gợi ý: `long-method`, `system-out`, `magic-number`.
2. `clean-003` (senior): switch/if-else theo loại thanh toán rải khắp nơi → Strategy (interface + enum/map). smells: `if-chain`, `dup-string`, `string-eq`.
3. `clean-004` (senior): xử lý exception tệ: `catch (Exception e) {}`, `printStackTrace`, trả `null` cho List, không đóng resource → custom exception, try-with-resources, `List.of()`. smells: `empty-catch`, `print-stack`, `null-collection`, `resource-leak`.
4. `clean-005` (lead): class giữ trạng thái `static` mutable, public field, `new Date()` trong logic → bất biến, inject `Clock`, đóng gói. smells: `static-mutable`, `public-field`, `hidden-clock`.

Yêu cầu bắt buộc (script tự kiểm):
- starter và reference **cùng pass 100%** test (test giữ hành vi, ≥ 6 case gồm edge case); starter phải chứa mọi `smells` đã khai báo.
- reference: điểm `App.clean.check` ≥ 85, không finding mức high, hơn starter ≥ 15 điểm.
- explain ≥ 1200 ký tự: `**Tóm tắt:**`, từng bước refactor, bảng trước/sau, một sơ đồ `~~~flow` (cấu trúc sau refactor), `> Senior tip:`.
- Chỉ JDK chuẩn, Java 17, không class public ngoài `Main`. Không backtick, không `${` trong template literal.

## Kiểm tra
`node scripts/test-clean.js clean-002` (từng bài), rồi `node scripts/test-clean.js`, `node scripts/validate.js` → OK.
Muốn xem điểm và finding của một đoạn code: `node -e "const c=require('./js/core/cleancode.js');console.log(c.check(require('fs').readFileSync('x.java','utf8')))"`.

## Notes
- Đã thêm đủ 4 kata `clean-002`..`clean-005` vào `js/data/clean.js` (giữ nguyên `clean-001`), mỗi bài một nhóm smell đúng đề: 002 long-method/system-out/magic-number (checkout 64 dòng), 003 if-chain/dup-string/string-eq (Strategy bằng enum implements interface), 004 empty-catch/print-stack/null-collection/resource-leak (try-with-resources + `LineReadException`), 005 static-mutable/public-field/hidden-clock (đóng gói + inject `Clock` + record bất biến). Mỗi explain ≥1200 ký tự: **Tóm tắt:**, các bước refactor, bảng trước/sau, sơ đồ `~~~flow`, `> Senior tip:`; ≥6 test/bài (thực tế 9–18 check) gồm edge case.
- `node scripts/test-clean.js <id>` từng bài đều OK (starter và reference cùng pass 100%; điểm checker starter→reference: 002: 73→100, 003: 0→100, 004: 46→100, 005: 81→100); `node scripts/test-clean.js` toàn bộ OK 5/5.
- `node scripts/validate.js clean.js` (bản lọc theo file, chạy nền đến khi xong): chỉ báo 5 lỗi markup trong explain của 003/004 (thiếu một `}}` và dấu `{}` trong inline code) — đã sửa hết; sau đó `node scripts/check-owned.js tasks/T3581-clean-katas-1.md` in `check-owned: OK` (validate phần clean không còn lỗi; Java test từng kata mới chạy 3 lần đều xanh — lưu ý lần chạy trước fail giả clean-004 do timeout JVM 45s khi máy quá tải, chạy lại 3/3 xanh và check-owned lần sau OK).
- Thay đổi hành vi có chủ đích ở clean-004 (đã ghi rõ trong explain/Senior tip của bài): limit ≤0 và input null trước đây trả null/NPE, bản sạch trả `List.of()`; lỗi đọc thật trước đây bị nuốt nay ném `LineReadException`. Test đặc tả cố ý chỉ bao phủ đường dữ liệu bình thường để xanh ở cả hai bản.
- Không sửa file nào khác ngoài `js/data/clean.js` và file task này; `js/data/index-light.js` / related-index có thay đổi trong worktree là do agent khác + bước build-light-index nội bộ của check-owned, không thuộc task này. Không git commit.
- Bổ sung lần chạy tiếp nối: sửa hai điểm chuẩn hành vi trong reference — clean-002 `sendConfirmation()` giữ nguyên định dạng bản ghi mail `email|tiêu đề|nội dung` của starter (trước rút thành `email|tổng`), clean-004 nhánh `limit <= 0` của `readLinesUpTo()` đóng Reader nhận vào bằng try-with-resources như các nhánh khác. Đã chạy lại: `test-clean.js clean-002` và `clean-004` OK (reference vẫn 100/100), `test-clean.js` toàn bộ OK 5/5, `validate.js` không còn lỗi nào thuộc `clean.js` (các lỗi hiện tại thuộc `lessons-jvm.js`/`labs-incident.clean.js` của task khác), `check-owned` in `check-owned: OK (js/data/clean.js)` (chạy RUNS=1 vì bản mặc định 3 vòng vượt quá thời gian chờ khi máy dùng chung quá tải; nội dung cuối của từng kata đã chạy thực tế ≥2 lần).
Reviewed-by: verify-only (code/UI task)
