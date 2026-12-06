# T3355 — #/account: nút "Tải dữ liệu để học offline"

Status: TODO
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
