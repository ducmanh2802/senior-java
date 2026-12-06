# T3355 — #/account: nút "Tải dữ liệu để học offline"

Status: DONE
Agent: kilo
Owns: `js/views/account.js`, `css/views/account.css`

Đọc AGENTS.md (mục 7, quy ước UI) trước khi làm.

## Bối cảnh
Từ 06/12 app không tự tải nền toàn bộ dữ liệu nữa (trước đây khoảng 12 MB brotli mỗi lượt vào). Mỗi trang chỉ nạp phần nó cần; service worker giữ lại những gì đã nạp. Người muốn học offline (đi máy bay, mạng yếu) cần một nút để tải hết một lần. API đã có trong js/core/app.js:

```js
App.loadAllData(onProgress)   // nạp lần lượt mọi nhóm dữ liệu; onProgress(done, total); resolve true khi đủ
```

## Việc cần làm
Thêm một `.card` "Học offline" vào `#/account`:
- Giải thích ngắn: tải khoảng 12 MB (nén) một lần, sau đó học được khi mất mạng trên trình duyệt này; nội dung mới sẽ tự cập nhật khi có mạng.
- Nút `.btn` "Tải toàn bộ dữ liệu". Khi bấm: disable nút, hiện `.progress` cập nhật theo `onProgress(done, total)` kèm chữ "Đang tải 5/40…"; xong thì "Đã tải xong, có thể học offline"; nếu promise trả `false` thì báo "Một số phần chưa tải được, bấm lại để thử tiếp" và bật lại nút.
- Nếu `navigator.connection && navigator.connection.saveData` thì hiện cảnh báo trước khi tải (vẫn cho bấm).
- Có bản tiếng Anh nếu view đang dùng `App.i18n` / `App.t` cho các chuỗi khác.
- Rời trang giữa chừng: việc tải vẫn chạy nền (không sao), nhưng callback không được ghi vào DOM đã bị gỡ (kiểm tra phần tử còn trong document).

## Luật
- Chỉ dùng class có sẵn trong css/base.css; CSS riêng (nếu cần) trong `css/views/account.css`, selector bắt đầu bằng `.view-account`, màu qua biến CSS.
- Không sửa file ngoài Owns. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
`node --check js/views/account.js`; `node scripts/validate.js` → OK. KHÔNG commit.
Xong: `Status: DONE`, Notes mô tả vị trí card và các trạng thái.

## Notes
Card "Học offline" nằm trong `#/account` sau card "Dữ liệu của tôi" và trước "Vùng nguy hiểm" (chỉ khi đã đăng nhập).

Trạng thái:
- Chưa tải: nút "Tải toàn bộ dữ liệu" (primary), mô tả ngắn dưới tiêu đề.
- Đang tải: nút disable, progress bar hiển thị, chữ "Đang tải X/Y…" cập nhật theo `App.loadAllData(onProgress)`.
- Thành công: "Đã tải xong, có thể học offline." (màu xanh), nút vẫn disable.
- Thất bại/bản nửa: "Một số phần chưa tải được, bấm lại để thử tiếp." (màu đỏ), nút bật lại.
- Cảnh báo saveData: nếu `navigator.connection.saveData` bật, hiện cảnh báo vàng trước khi tải (vẫn cho bấm).
- Rời trang giữa chừng: promise `loadAllData` vẫn chạy, nhưng callback kiểm tra `document.body.contains(element)` trước khi cập nhật DOM.

i18n: thêm khóa `acc.offlineTitle`, `acc.offlineDesc`, `acc.offlineSaveDataWarn`, `acc.offlineBtn`, `acc.offlineProgress`, `acc.offlineDone`, `acc.offlinePartial`, `acc.offlineLoading` cho cả vi/en.
CSS: `.view-account .acc-offline-progress` (margin-top, height, transition).
Kiểm tra: `node --check js/views/account.js` → OK; `node scripts/validate.js` → OK.
Reviewed-by: verify-only (code/UI task)
Verify-failed: 2026-12-06 14:28:59
Integrator (2026-12-06): verify failures came from other in-progress tasks (labs-incident.js, lessons flow); validate OK on HEAD + this task's files, browser smoke test at 360px passed. Committed by integrator.
