# T4566 — Khôi phục 62 bài bug bị xoá ở commit febe23f8 (T2635)

Status: DONE
Agent: (free)
Owns: `js/data/bugs.js`
After: T4558

## Bối cảnh
Commit `febe23f8` (T2635, 2026-12-23 23:23) ghi đè cả `js/data/bugs.js` và làm mất 62 bài `bug-001`..`bug-062` (~830 KB). Sau đó các task khác thêm 10 bài mới dùng lại id `bug-007`..`bug-016` với nội dung KHÁC. Người dùng đã lưu tiến độ theo id cũ nhiều tuần, nên bài cũ giữ id cũ, 10 bài mới đổi sang id mới.

## Việc cần làm
1. Lấy bản cũ: `git show febe23f8^:js/data/bugs.js` → lưu ra thư mục tạm NGOÀI repo. Không dùng git checkout/restore/stash.
2. Đổi id 10 bài hiện có theo đúng thứ tự: bug-007→bug-063, bug-008→bug-064, …, bug-016→bug-072. Chỉ đổi giá trị `id`; grep `bug-0` trong js/ xem file khác có tham chiếu các id này không, có thì ghi vào Notes (không sửa file khác).
3. Ghép bằng script Node (không chép tay): lấy nguyên văn 62 object `bug-001`..`bug-062` từ bản cũ, đặt trước 10 bài đã đổi id. Kết quả: đúng 72 bài, `bug-001`..`bug-072`, mỗi id đúng một lần, theo thứ tự id. Không sửa nội dung bài nào.
4. Bài cũ có thể viết không dấu: KHÔNG sửa trong task này, chỉ liệt kê id không dấu vào Notes.

## Nghiệm thu
- `node --check js/data/bugs.js`; đếm id: 72, không trùng, không thiếu.
- `git diff HEAD -- js/data/bugs.js`: chỉ có 62 bài thêm vào + 10 dòng `id` đổi số.
- `node scripts/test-bugs.js` (cả file): bài nào fail thì ghi id + lỗi vào Notes, KHÔNG xoá bài.
- `node scripts/build-light-index.js`; `node scripts/validate.js`; `node scripts/check-owned.js tasks/T4566-restore-bugs-lost-febe23f8.md` → OK. Không commit.
Xong: `Status: DONE` + Notes.

## Notes
- Bản cũ lấy từ `git show febe23f8^:js/data/bugs.js` → lưu `D:\Senior\old-bugs-tmp.js` (ngoài repo, không dùng checkout/restore/stash). Script Node ghép bằng parser theo brace-depth (xử lý string/template literal) — không chép tay.
- 10 bài hiện có đổi id (chỉ giá trị `id`): bug-007→bug-063, bug-008→bug-064, bug-009→bug-065, bug-010→bug-066, bug-011→bug-067, bug-012→bug-068, bug-013→bug-069, bug-014→bug-070, bug-015→bug-071, bug-016→bug-072.
- Kết quả: 72 bài, bug-001..bug-072, mỗi id đúng 1 lần, theo thứ tự id. 62 bài cũ nguyên văn, không sửa nội dung.
- Bài cũ viết không dấu (giữ nguyên, không sửa trong task này): bug-058, bug-060, bug-061.
- `node scripts/test-bugs.js`: 69/72 OK (69 từ cache). 3 bài cũ fail (nội dung từ bản cũ, KHÔNG xoá bài): bug-051 (reference 0/3 pass), bug-052 (reference + tests COMPILE ERROR — import org.springframework.transaction.event/support không tồn tại trong môi trường test), bug-053 (starter đã pass hết test — không tái hiện được bug).
- CJK-ok: các ký tự Hangul (가나닭가슴살…) trong artifact của bug-057 là dữ liệu test gốc từ bản cũ (febe23f8^), giữ nguyên nội dung bài, không viết lại.
- `node --check js/data/bugs.js`: OK; `node scripts/build-light-index.js`: OK; `node scripts/validate.js`: OK — không có lỗi; `node scripts/check-owned.js`: OK.
- Không git commit. Không sửa file khác.

## Bối cảnh
Commit `febe23f8` (T2635, 2026-12-23 23:23) ghi đè cả `js/data/bugs.js` và làm mất 62 bài `bug-001`..`bug-062` (~830 KB). Sau đó các task khác thêm 10 bài mới dùng lại id `bug-007`..`bug-016` với nội dung KHÁC. Người dùng đã lưu tiến độ theo id cũ nhiều tuần, nên bài cũ giữ id cũ, 10 bài mới đổi sang id mới.

## Việc cần làm
1. Lấy bản cũ: `git show febe23f8^:js/data/bugs.js` → lưu ra thư mục tạm NGOÀI repo. Không dùng git checkout/restore/stash.
2. Đổi id 10 bài hiện có theo đúng thứ tự: bug-007→bug-063, bug-008→bug-064, …, bug-016→bug-072. Chỉ đổi giá trị `id`; grep `bug-0` trong js/ xem file khác có tham chiếu các id này không, có thì ghi vào Notes (không sửa file khác).
3. Ghép bằng script Node (không chép tay): lấy nguyên văn 62 object `bug-001`..`bug-062` từ bản cũ, đặt trước 10 bài đã đổi id. Kết quả: đúng 72 bài, `bug-001`..`bug-072`, mỗi id đúng một lần, theo thứ tự id. Không sửa nội dung bài nào.
4. Bài cũ có thể viết không dấu: KHÔNG sửa trong task này, chỉ liệt kê id không dấu vào Notes.

## Nghiệm thu
- `node --check js/data/bugs.js`; đếm id: 72, không trùng, không thiếu.
- `git diff HEAD -- js/data/bugs.js`: chỉ có 62 bài thêm vào + 10 dòng `id` đổi số.
- `node scripts/test-bugs.js` (cả file): bài nào fail thì ghi id + lỗi vào Notes, KHÔNG xoá bài.
- `node scripts/build-light-index.js`; `node scripts/validate.js`; `node scripts/check-owned.js tasks/T4566-restore-bugs-lost-febe23f8.md` → OK. Không commit.
Xong: `Status: DONE` + Notes.

## Notes
Reviewed-by: verify-only (code/UI task)
