# T3021 — Video minh hoạ + tài liệu đọc thêm cho từng chặng lộ trình (#/path)

Status: DONE
Agent: claude
Owns: `js/data/path.js`, `js/views/path.js`, `css/views/path.css`, `scripts/videos-verified.js`, `scripts/check-path-media.js`

Mỗi chặng lộ trình có 2–4 video YouTube (đã kiểm tra tồn tại qua oEmbed) xem ngay trong app + 2–4 bài đọc từ blog uy tín (link, không chép nội dung).

## Notes
- Đã thêm `videos` (3–4/chặng, tổng 88) + `reads` (3–4/chặng, tổng 77) cho cả 25 chặng (15 `PATH` + 10 `PATH_PLATFORM`). Mọi video đã kiểm tra qua YouTube oEmbed (title/channel lấy đúng từ oEmbed) và được thêm vào `scripts/videos-verified.js` (84 id mới, 4 id k8s/Helm đã có sẵn). Bỏ các video có `[ ]` trong tiêu đề. Mọi link đọc thêm trả HTTP 200 (curl -L); bài của vladmihalcea.com bị Cloudflare chặn (403 cả với URL không tồn tại) nên thay bằng Baeldung, bài Netflix (redirect Medium) thay bằng Brendan Gregg USE Method.
- View `#/path`: mỗi chặng có "🎬 Video minh hoạ" (thẻ: tiêu đề, kênh, ghi chú, "▶ Xem" → iframe youtube-nocookie 16:9 tạo khi bấm, "✕ Đóng", "Mở YouTube ↗"; chỉ mở 1 video; đóng chặng hoặc rời view thì gỡ iframe) và "📚 Đọc thêm". Có i18n vi/en, aria-label, CSS `.view-path`, responsive 360px.
- `node scripts/check-path-media.js` → OK — 25 chặng, 88 video, 77 bài đọc. Đã chạy render test tạm bằng browser-shim (không lỗi, không có 'undefined'/'NaN', bật/tắt video đúng), đã xoá file test.
- **Cần integrator sửa `scripts/validate.js`** (không thuộc quyền task này): thêm `'videos', 'reads'` vào set `allowed` của PATH (dòng ~496) và PATH_PLATFORM (dòng ~556); nên gọi thêm `scripts/check-path-media.js` trong validate. Hiện validate báo 50 lỗi mới `field lạ "videos"/"reads"`. Các lỗi khác (câu hỏi `design-007`, `architecture-0xx` không tồn tại; `index-light.js` cũ) đã có từ trước, không do task này.
