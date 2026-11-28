# T2862 — TOEIC L&R đề 3: Part 4

Status: DONE
Agent: kilo
Owns: `js/data/toeic-lr-3c.js`
After: T2860

## Notes
Đã điền đầy đủ 10 unit Part 4 (câu 71–100) trong `js/data/toeic-lr-3c.js`:
- Unit 01 (71–73): thông báo cải tạo văn phòng (implied), unit 02 (74–76): tin nhắn xác nhận phỏng vấn, unit 03 (77–79): quảng cáo phần mềm kế toán, unit 04 (80–82): bản tin doanh nghiệp + graphic, unit 05 (83–85): giới thiệu diễn giả (implied), unit 06 (86–88): hướng dẫn tham quan bảo tàng + graphic, unit 07 (89–91): thông báo picnic công ty, unit 08 (92–94): tin nhắn bảo trì IT (implied), unit 09 (95–97): hội thảo trực tuyến + graphic, unit 10 (98–100): thông báo thẻ bảo mật.
- Không trùng tình huống/từ vựng chính với đề 1 (toeic-lr-1c).
- Mỗi unit có script 82–104 từ (sp N, 80–190), accent trộn us/uk/au/ca, vi (dịch có dấu) + vocab 5 mục.
- Đáp án rải đều: A=8, B=7, C=8, D=7 (tối đa 8/30 ≤ 35%).
- Type câu hỏi: gist 10, detail 11, implied 3 (≥2), graphic 3, next-action 3 (≥2 bài có graphic: unit 04, 06, 09).
- verify: `node --check` OK, `node scripts/check-toeic-lr.js` OK, `node scripts/validate.js` OK — không có lỗi.

Điền `js/data/toeic-lr-3c.js` (thay dòng giữ chỗ bằng `(window.TOEIC_LR = window.TOEIC_LR || []).push({...}, ...)`), đề 3: Part 4 (10 bài nói, câu 71–100: thông báo, tin nhắn thoại, quảng cáo, bản tin, giới thiệu diễn giả, hướng dẫn tham quan; ≥ 2 bài có graphic ở cuối, ≥ 2 câu implied). Đọc file `toeic-lr-1c.js` để **không trùng** tình huống/từ vựng chính với đề 1.

Đọc **docs/TOEIC-LR.md** (bản quyền, format, schema, quy tắc) và AGENTS.md mục 5. Đề phải **tự viết**, bám format và xu hướng các đề ETS mới nhất (2024–2026): chủ đề business đời thường, hội thoại 3 người, câu hỏi graphic, câu "What does the man mean when he says…", text message/online chat, đoạn ba (triple passages), Part 5 nặng từ loại + từ vựng collocation. **Không chép** câu, script, đoạn văn từ sách ETS hay "đề thi thật" lan truyền. Độ khó trộn như đề thật (khoảng 30% dễ, 50% trung bình, 20% khó, câu khó dồn về cuối mỗi part).

## Luật
- Tiếng Anh tự nhiên, đúng ngữ pháp, giọng business; distractor là bẫy TOEIC thật (đồng âm, lặp từ, sai thì, sai người, có nhắc nhưng không trả lời câu hỏi).
- `explain` tiếng Việt CÓ DẤU: trích câu then chốt trong script/đoạn văn, vì sao đúng, vì sao từng phương án sai (gọi tên kiểu bẫy). Có `vi` (dịch) và `vocab` cho mỗi unit (trừ Part 5 có thể bỏ `vi`).
- Đáp án rải đều (không vị trí nào > 35% trong part).
- Chỉ sửa file bạn sở hữu. Không backtick, không `${`. KHÔNG commit, không mở trình duyệt.

## Nghiệm thu
`node --check js/data/toeic-lr-3c.js`; `node scripts/check-toeic-lr.js` → không có lỗi thuộc file của bạn; `node scripts/validate.js` → không có lỗi thuộc file của bạn.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi số unit/câu, phân bố đáp án, các type câu hỏi đã dùng.

## Notes
Reviewed-by: verify-only (code/UI task)
