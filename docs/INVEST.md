# Học đầu tư (`#/invest`) — chỉ tài khoản admin

Mục học tài chính cá nhân & đầu tư cho kỹ sư phần mềm ở Việt Nam, học dần từng bài. **Nội dung giáo dục, không phải khuyến nghị mua/bán.** Không nêu mã cổ phiếu cụ thể; phí, thuế, luật chỉ mô tả cơ chế và chỉ chỗ kiểm tra (sàn, công ty chứng khoán, văn bản pháp luật).

## Các file

| File | Vai trò |
|---|---|
| `js/views/invest.js` | View: 3 tab Bài học / Công cụ / Nhật ký, kiểm tra quyền admin |
| `css/views/invest.css` | Style, mọi selector bắt đầu bằng `.view-invest` |
| `js/data/invest.js` | `window.INVEST`: 10 module (schema ở đầu file) |
| `scripts/check-invest.js` | Kiểm tra schema; được `scripts/validate.js` gọi |
| `js/core/data-manifest.js` | Group `invest` là **gated** (không enumerable, nằm trong `M.gated`) để không bị idle prefetch; route `invest: []` |
| `index.html` | Link nav (nhóm "Sự nghiệp") có `data-admin-only hidden` + đoạn script inline hiện link khi role là admin |
| `js/core/i18n.js` | Key `nav.invest`, `navd.invest`, `invest.*` (vi + en) |

## Quyền truy cập: chỉ là UI gate

1. **Link nav** `[data-admin-only]` mặc định `hidden`. Script inline cuối `index.html` (chạy sau `auth.js`) gọi `App.auth.profile()` khi có user và chỉ hiện link nếu `role === 'admin'`; chạy lại mỗi lần `App.auth.onChange`.
2. **Route** `#/invest`: `render()` hiện "Đang kiểm tra quyền…", rồi kiểm tra `App.auth.enabled`, `App.auth.user`, `(await App.auth.profile()).role === 'admin'` (cache 5 phút theo user id, xoá khi đăng nhập/đăng xuất). Không đạt thì chỉ hiện thẻ "Mục này chỉ dành cho tài khoản quản trị". Đạt thì **mới** gọi `App.need(['invest'])` để tải `js/data/invest.js`.
3. Group `invest` không nằm trong `Object.keys(groups)` nên idle prefetch của `app.js` không bao giờ tải nó cho người dùng thường.

**Giới hạn (quan trọng):** site là tĩnh. `js/data/invest.js` vẫn **tải công khai được** từ repo GitHub, Vercel và jsDelivr CDN bởi bất kỳ ai biết đường dẫn. Gate ở trên chỉ ẩn mục khỏi giao diện. Vì vậy file dữ liệu chỉ chứa **tài liệu giáo dục chung**, không có gì cá nhân hay nhạy cảm. Muốn bảo vệ thật thì phải chuyển nội dung sang Supabase (bảng có RLS `role = 'admin'`) hoặc một API function kiểm tra JWT, không để trong `js/data/`.

`role` đọc từ bảng `profiles` qua Supabase, bảo vệ bởi RLS; người dùng không tự sửa được role của mình (`supabase/schema.sql`: trình duyệt chỉ được update `display_name`). Dù vậy, một người tự sửa JS trong trình duyệt vẫn có thể bỏ qua gate ở client — đó là lý do nội dung phải coi như công khai.

## Dữ liệu cá nhân của admin

Lưu trong `App.store.data.invest` (localStorage + đồng bộ cloud theo tài khoản, riêng tư cho tài khoản đó):

```js
{
  done:    { 'inv-01': 1733000000000 },          // đã học
  answers: { 'inv-01': { 0: 1, 1: 2 } },         // câu kiểm tra: index đáp án đã chọn
  tools:   { compound: { monthly: 5000000, … } },// giá trị nhập ở tab Công cụ
  journal: [{ id, topic, thesis, risks, decision, date, createdAt, updatedAt, deleted? }]
}
```

Journal theo AGENTS §15: mỗi mục có `id` + `updatedAt`; xoá thì đặt `deleted: true` (và xoá nội dung chữ), không xoá khỏi mảng. Lưu ý: `merge()` trong `js/core/auth.js` hiện chưa gộp `invest` theo id, mà bản local thắng cả object (đề xuất ở task T3079).

## Công cụ (thuần client, không gọi mạng)

- **Lãi kép & DCA**: góp cuối mỗi tháng, lãi tháng = lãi năm / 12. `FV = P(1+i)^n + C((1+i)^n − 1)/i`. Giá trị thực = FV / (1 + lạm phát)^năm. Ví dụ kiểm thử: 1.000.000 ₫/tháng, 12%/năm, 10 năm → 230.038.689 ₫.
- **Quỹ dự phòng**: chi phí thiết yếu × số tháng; còn thiếu; số tháng để đủ.
- **Phân bổ theo tuổi & khẩu vị** (minh hoạ): (100/110/120 − tuổi)% cổ phiếu, giới hạn 10–90; tối đa 10% vàng; còn lại trái phiếu/tiền gửi.
- **Khối lượng vị thế**: `min(vốn × %rủi ro / (giá mua − giá cắt lỗ), vốn / giá mua)`, làm tròn xuống theo lô. Chưa tính phí, thuế, gap.

## Thêm / sửa module

1. Sửa `js/data/invest.js` theo schema ở đầu file (id `inv-NN`, `order` tăng dần, `level` basic|intermediate|advanced, `body` ≥ 1500 ký tự, mở đầu `**Tóm tắt:**`, kết thúc bằng `> Lưu ý: nội dung giáo dục, không phải khuyến nghị đầu tư.`, 2–3 câu `check` có 4 options).
2. `node scripts/check-invest.js` rồi `node scripts/validate.js`.
3. Không ghi con số phí/thuế/luật như thể chắc chắn hiện hành; ghi cơ chế + nơi kiểm tra.
