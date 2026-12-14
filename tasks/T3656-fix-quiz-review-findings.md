# T3656 — Sửa 3 câu trắc nghiệm sai/mập mờ: qz-banking-059, qz-concurrency-115, qz-kotlin-074

Status: DONE
Agent: (free)
Owns: `js/data/quiz-design.js`, `js/data/quiz-java.js`

Review (2026-12-14). Lưu ý: qz-banking-059 nằm trong js/data/quiz-design.js; qz-concurrency-115 và qz-kotlin-074 nằm trong js/data/quiz-java.js — task này Owns cả hai file (dòng Owns dưới đây bổ sung).
1. **qz-banking-059** (Chọn 2): phương án 0 (hai bảng key riêng) và 3 (lưu key sau commit, khác transaction) cũng gây trùng thật, nên đáp án [1,2] không chặt. Sửa đề/phương án để đúng 2 đáp án đúng thật, explain nói rõ vì sao từng phương án sai.
2. **qz-concurrency-115**: explain tự mâu thuẫn (lúc gọi "timeout cũ + retry mới", lúc "timeout mới + retry cũ"). Viết lại explain nhất quán với đáp án.
3. **qz-kotlin-074**: phương án lủng củng ("let trong trong"), 0 và 2 khó phân biệt. Viết lại phương án rõ nghĩa, chỉ 1 đáp án đúng.
Quiz: đúng schema AGENTS.md mục 4 (4 options không trùng, answer hợp lệ, "(Chọn N)" khớp).

## Luật
- Đọc AGENTS.md (mục 4–6; mục 5 markup: không backtick, không ký hiệu đô-la + ngoặc nhọn trong template literal).
- Task sửa lỗi: được sửa nội dung có sẵn của ĐÚNG các id nêu trên; không xoá mục, không đổi id, số mục trước/sau bằng nhau. Đọc bằng `node scripts/qtool.js show <file> <id>`, KHÔNG đọc cả file.
- Chỉ sửa chỗ sai và phần bị kéo theo (ví dụ đời thực, trả lời mẫu dựa trên nhận định sai). Không chắc thì viết ở mức nguyên lý, bỏ chi tiết.
- Không commit.

## Nghiệm thu
`node --check` file; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file task này>` → OK.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa`.

## Notes

- qz-banking-059: options 0 và 3 đổi thành các biện pháp an toàn (key chung, lưu cùng transaction), nên chỉ còn 1 và 2 là nguyên nhân duplicate thật. answer giữ [1,2].
- qz-concurrency-115: explain giữ hai chiều xen kẽ nhưng nhất quán với đáp án (volatile chỉ bảo đảm từng trường; snapshot bằng object immutable + 1 volatile ref).
- qz-kotlin-074: bỏ multi, đổi q thành "nhận định nào đúng", rút gọn còn 4 options rõ nghĩa, answer = 0.
Reviewed-by: kilo (T3656R)
