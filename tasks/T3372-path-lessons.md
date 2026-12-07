# T3372 — Đưa 338 bài học chưa có chặng vào lộ trình (#/path)

Status: TODO
Agent: kilo
Owns: `js/data/path.js`

Đọc AGENTS.md (mục 2, 4, 6), đầu file `js/data/path.js` (schema chặng) và `js/views/path.js` (cách view hiển thị chặng, khoá/mở chặng) trước khi làm.

## Bối cảnh
- `node scripts/validate.js` cảnh báo `path.js: có 338 bài học không nằm trong PATH`.
- `#/path` hiện có 15 chặng với 187 bài, trong khi có 533 bài học.
- Bài mới do pipeline thêm hằng ngày không bao giờ xuất hiện trong lộ trình.

## Việc cần làm
1. Liệt kê bài chưa có chặng (id, track, level, order).
   - Gợi ý: đọc `window.DATA_INDEX.lessons` từ `js/data/index-light.js` trong Node, rồi so với các mảng `lessons` của PATH.
2. Xếp từng bài vào chặng phù hợp nhất theo track và level:
   - chặng có cùng chủ đề;
   - mid → giai đoạn "Nền tảng"/"Vững vàng", senior/lead → "Senior";
   - giữ thứ tự `order` trong cùng track.
3. Một chặng quá dài (hơn khoảng 25 bài) thì tách thành chặng mới cùng phase, id `path-NN` nối tiếp, có `title`, `weeks`, `goal` ngắn.
   - Đọc schema đầu file; điền đủ field bắt buộc (`questions` lấy vài id câu hỏi có thật cùng chủ đề).
4. Cả hai lộ trình ("Java → Senior" và "Java → Platform Engineer", nếu file có nhiều lộ trình): bài thuộc chủ đề platform (devops, aws, osnet…) vào lộ trình Platform.
   - Không có lộ trình phù hợp thì đưa vào lộ trình chung.
5. Không xoá hay đổi thứ tự bài đã có trong chặng cũ (người học đang có tiến độ theo chặng).

## Luật
- Chỉ sửa file trong Owns. Không dùng backtick, không viết `${` trong template literal.
- Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/data/path.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.` và KHÔNG còn cảnh báo "bài học không nằm trong PATH" (hoặc ghi vào Notes vì sao một số bài cố ý để ngoài).
- KHÔNG commit.
- Xong: `Status: DONE`; Notes có bảng chặng → số bài trước/sau và các chặng mới.

## Notes
