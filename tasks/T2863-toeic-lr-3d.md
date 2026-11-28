# T2863 — TOEIC L&R đề 3: Part 5–6

Status: DONE
Agent: kilo
Owns: `js/data/toeic-lr-3d.js`
After: T2860

Điền `js/data/toeic-lr-3d.js` (thay dòng giữ chỗ bằng `(window.TOEIC_LR = window.TOEIC_LR || []).push({...}, ...)`), đề 3: Part 5 (30 câu 101–130: khoảng 40% từ loại/ngữ pháp, 40% từ vựng/collocation, còn lại giới từ/liên từ/đại từ) và Part 6 (4 đoạn, câu 131–146, mỗi đoạn 1 câu chèn câu). Đọc file `toeic-lr-1d.js` để **không trùng** tình huống/từ vựng chính với đề 1.

Đọc **docs/TOEIC-LR.md** (bản quyền, format, schema, quy tắc) và AGENTS.md mục 5. Đề phải **tự viết**, bám format và xu hướng các đề ETS mới nhất (2024–2026): chủ đề business đời thường, hội thoại 3 người, câu hỏi graphic, câu "What does the man mean when he says…", text message/online chat, đoạn ba (triple passages), Part 5 nặng từ loại + từ vựng collocation. **Không chép** câu, script, đoạn văn từ sách ETS hay "đề thi thật" lan truyền. Độ khó trộn như đề thật (khoảng 30% dễ, 50% trung bình, 20% khó, câu khó dồn về cuối mỗi part).

## Luật
- Tiếng Anh tự nhiên, đúng ngữ pháp, giọng business; distractor là bẫy TOEIC thật (đồng âm, lặp từ, sai thì, sai người, có nhắc nhưng không trả lời câu hỏi).
- `explain` tiếng Việt CÓ DẤU: trích câu then chốt trong script/đoạn văn, vì sao đúng, vì sao từng phương án sai (gọi tên kiểu bẫy). Có `vi` (dịch) và `vocab` cho mỗi unit (trừ Part 5 có thể bỏ `vi`).
- Đáp án rải đều (không vị trí nào > 35% trong part).
- Chỉ sửa file bạn sở hữu. Không backtick, không `${`. KHÔNG commit, không mở trình duyệt.

## Nghiệm thu
`node --check js/data/toeic-lr-3d.js`; `node scripts/check-toeic-lr.js` → không có lỗi thuộc file của bạn; `node scripts/validate.js` → không có lỗi thuộc file của bạn.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes ghi số unit/câu, phân bố đáp án, các type câu hỏi đã dùng.

## Notes
- 34 unit: Part 5 = 30 unit (câu 101–130), Part 6 = 4 đoạn (câu 131–146, mỗi đoạn 1 câu chèn câu 134/138/142/146).
- Phân bố đáp án Part 5: A=7, B=7, C=9, D=7 (không vị trí nào > 35%). Part 6: mỗi vị trí 4/16.
- Type Part 5: word-form 6, verb-tense 4, vocabulary 5, preposition 5, pronoun 3, conjunction 2, relative-clause 2, comparison 2, synonym 1 (tổng 30; ~40% từ loại/ngữ pháp, ~40% từ vựng/collocation).
- Part 6: word-form 3, preposition 6, vocabulary 2, comparison 1, verb-tense 1, sentence-insert 4.
- Chủ đề mới, không trùng đề 1/2: tuyển dụng, bảo tàng, đền bù chuyến bay, hồ sơ dự thầu, phần mềm, cafe góc phố, hợp tác đại học, phục chế tranh, thí nghiệm, ngân sách, phòng thí nghiệm, chính phủ, thực tập sinh, đổi hàng, bảo trì máy, ký kết, thuyết trình; Part 6: quảng cáo catering, memo nâng cấp máy in, email hội nghị thiết kế, bài báo xe đạp dùng chung.
- Kiểm tra: `node --check` OK; `node scripts/check-toeic-lr.js` OK; `node scripts/validate.js` OK (cảnh báo path.js là có sẵn, không thuộc file này).
Reviewed-by: verify-only (code/UI task)
