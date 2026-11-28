# T2861 — TOEIC L&R đề 3: Part 3

Status: DONE
Agent: kilo
Owns: `js/data/toeic-lr-3b.js`
After: T2860

Điền `js/data/toeic-lr-3b.js` (thay dòng giữ chỗ bằng `(window.TOEIC_LR = window.TOEIC_LR || []).push({...}, ...)`), đề 3: Part 3 (13 hội thoại, câu 32–70; ≥ 2 hội thoại 3 người, ≥ 3 bài có graphic ở 3 hội thoại cuối như đề thật, ≥ 2 câu implied). Đọc file `toeic-lr-1b.js` để **không trùng** tình huống/từ vựng chính với đề 1.

Đọc **docs/TOEIC-LR.md** (bản quyền, format, schema, quy tắc) và AGENTS.md mục 5. Đề phải **tự viết**, bám format và xu hướng các đề ETS mới nhất (2024–2026): chủ đề business đời thường, hội thoại 3 người, câu hỏi graphic, câu "What does the man mean when he says…", text message/online chat, đoạn ba (triple passages), Part 5 nặng từ loại + từ vựng collocation. **Không chép** câu, script, đoạn văn từ sách ETS hay "đề thi thật" lan truyền. Độ khó trộn như đề thật (khoảng 30% dễ, 50% trung bình, 20% khó, câu khó dồn về cuối mỗi part).

## Luật
- Tiếng Anh tự nhiên, đúng ngữ pháp, giọng business; distractor là bẫy TOEIC thật (đồng âm, lặp từ, sai thì, sai người, có nhắc nhưng không trả lời câu hỏi).
- `explain` tiếng Việt CÓ DẤU: trích câu then chốt trong script/đoạn văn, vì sao đúng, vì sao từng phương án sai (gọi tên kiểu bẫy). Có `vi` (dịch) và `vocab` cho mỗi unit (trừ Part 5 có thể bỏ `vi`).
- Đáp án rải đều (không vị trí nào > 35% trong part).
- Chỉ sửa file bạn sở hữu. Không backtick, không `${`. KHÔNG commit, không mở trình duyệt.

## Nghiệm thu
`node --check js/data/toeic-lr-3b.js`; `node scripts/check-toeic-lr.js` → không có lỗi thuộc file của bạn; `node scripts/validate.js` → không có lỗi thuộc file của bạn.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi số unit/câu, phân bố đáp án, các type câu hỏi đã dùng.

## Notes
- Đã điền đầy đủ `js/data/toeic-lr-3b.js`: 13 unit (câu 32–70), 3 câu/unit, id `lr3-p3-01..13`, test 3, part 3.
- 2 hội thoại 3 người: unit 03 (M, W, W2), unit 06 (W, M, M2).
- 3 bài có graphic ở 3 hội thoại cuối: unit 11 (phòng văn phòng), unit 12 (dịch vụ vận chuyển), unit 13 (gói bảo hiểm).
- 2 câu implied: unit 07 (câu 51), unit 10 (câu 60).
- Types đã dùng: gist 6, detail 13, next-action 11, suggestion-request 1, implied 2, graphic 6.
- Phân bố đáp án: A=9, B=11, C=9, D=10 (tối đa 11/39 < ngưỡng 35% = 13) — rải đều, không vị trí nào vượt quá.
- `node --check js/data/toeic-lr-3b.js` → OK; `node scripts/check-toeic-lr.js` → OK — dữ liệu TOEIC L&R hợp lệ.
- `node scripts/validate.js`: không có lỗi nào thuộc file `toeic-lr-3b.js`. Các lỗi còn lại (`q-english.js` backtick/{}, `index-light.js` cũ) nằm ở file của các agent khác (không sở hữu, không sửa theo luật 3 AGENTS.md).
- Không backtick, không `${` trong nội dung; `explain` tiếng Việt có dấu, trích script, phân biệt bẫy distractors; đáp án rải đều.
Reviewed-by: verify-only (code/UI task)
