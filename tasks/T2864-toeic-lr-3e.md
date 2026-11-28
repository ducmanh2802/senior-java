# T2864 — TOEIC L&R đề 3: Part 7

Status: DONE
Agent: kilo
Owns: `js/data/toeic-lr-3e.js`
After: T2860

Điền `js/data/toeic-lr-3e.js` (thay dòng giữ chỗ bằng `(window.TOEIC_LR = window.TOEIC_LR || []).push({...}, ...)`), đề 3: Part 7 (câu 147–200: 10 đoạn đơn 29 câu, 2 đoạn kép, 3 đoạn ba; ≥ 2 text message/online chat, ≥ 2 câu insert-sentence, ≥ 4 câu cross-reference). Đọc file `toeic-lr-1e.js` để **không trùng** tình huống/từ vựng chính với đề 1.

Đọc **docs/TOEIC-LR.md** (bản quyền, format, schema, quy tắc) và AGENTS.md mục 5. Đề phải **tự viết**, bám format và xu hướng các đề ETS mới nhất (2024–2026): chủ đề business đời thường, hội thoại 3 người, câu hỏi graphic, câu "What does the man mean when he says…", text message/online chat, đoạn ba (triple passages), Part 5 nặng từ loại + từ vựng collocation. **Không chép** câu, script, đoạn văn từ sách ETS hay "đề thi thật" lan truyền. Độ khó trộn như đề thật (khoảng 30% dễ, 50% trung bình, 20% khó, câu khó dồn về cuối mỗi part).

## Luật
- Tiếng Anh tự nhiên, đúng ngữ pháp, giọng business; distractor là bẫy TOEIC thật (đồng âm, lặp từ, sai thì, sai người, có nhắc nhưng không trả lời câu hỏi).
- `explain` tiếng Việt CÓ DẤU: trích câu then chốt trong script/đoạn văn, vì sao đúng, vì sao từng phương án sai (gọi tên kiểu bẫy). Có `vi` (dịch) và `vocab` cho mỗi unit (trừ Part 5 có thể bỏ `vi`).
- Đáp án rải đều (không vị trí nào > 35% trong part).
- Chỉ sửa file bạn sở hữu. Không backtick, không `${`. KHÔNG commit, không mở trình duyệt.

## Nghiệm thu
`node --check js/data/toeic-lr-3e.js`; `node scripts/check-toeic-lr.js` → không có lỗi thuộc file của bạn; `node scripts/validate.js` → không có lỗi thuộc file của bạn.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi số unit/câu, phân bố đáp án, các type câu hỏi đã dùng.

## Notes

Đã hoàn thành `js/data/toeic-lr-3e.js` (Part 7 đề 3, câu 147–200).

- **15 unit / 54 câu**: 10 đoạn đơn (147–175, 29 câu, unit 01–10), 2 đoạn kép (176–185, 5 câu/đoạn, unit 11–12), 3 đoạn ba (186–200, 5 câu/đoạn, unit 13–15).
- **Phân bố đáp án**: A 13, B 16, C 13, D 12 — vị trí cao nhất 29.6% (< 35%).
- **Type câu hỏi**: detail 38, cross-reference 9 (178, 180, 183, 185, 188, 193, 195, 198, 199), insert-sentence 2 (150, 159), implied 2 (163 text message, 166 online chat), main-idea 2, inference 1.
- **Đủ yêu cầu đề**: ≥2 insert-sentence, ≥2 đoạn text message/online chat có "what does X mean", ≥4 cross-reference.
- **Format**: mỗi unit có `vi` (dịch tiếng Việt có dấu) + `vocab`; `explain` tiếng Việt trích câu then chốt + gọi tên bẫy từng distractor. Không backtick, không `${`.
- Nội dung tự viết, chủ đề business đời thường (lễ kỷ niệm, hybrid work, bãi đỗ xe, khóa học, gia hạn phần mềm, chat IT, rà soát hiệu suất, review, hóa đơn, ra mắt sản phẩm, HR platform, an ninh mạng, chuyển kho, khảo sát CSKH), không trùng đề 1/2.
- Đã sửa 1 lỗi typo (chữ Ả Rập lọt vào `vi` unit 01) và cập nhật comment đầu file cho khớp số liệu thật.
- Kiểm tra: `node --check` OK; `node scripts/check-toeic-lr.js` OK; `node scripts/validate.js` → OK — không có lỗi.
Reviewed-by: verify-only (code/UI task)
