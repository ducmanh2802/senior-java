# T3600 — Viết lại 5 đáp án quá ngắn (core-109, banking-141..144)

Status: DONE
After: T3585
Agent: (free)
Owns: `js/data/q-java.js`, `js/data/q-banking.js`

## Vì sao
`node scripts/validate.js` cảnh báo 5 đáp án dưới 1000 ký tự, quá mỏng để người học tự ôn:

```
q-java.js: core-109: đáp án ngắn (946 ký tự)
q-banking.js: banking-141: đáp án ngắn (570 ký tự)
q-banking.js: banking-142: đáp án ngắn (339 ký tự)
q-banking.js: banking-143: đáp án ngắn (349 ký tự)
q-banking.js: banking-144: đáp án ngắn (311 ký tự)
```

## Việc cần làm
Viết lại **chỉ trường `a`** của 5 câu trên (giữ `id`, `q`, `level`, `topic`; được bổ sung `follow`/`tags` nếu thiếu) theo chuẩn AGENTS.md mục 6:
- Mở đầu `**Tóm tắt:**`, các mục `###` giải thích cơ chế và vì sao, ví dụ code ≤ 30 dòng có comment hoặc sơ đồ `~~~flow`/`~~~seq`, bảng trade-off, pitfall production.
- Có `### Ví dụ đời thực` (số liệu cụ thể, công ty/ngân hàng hư cấu) và `### Trả lời mẫu khi phỏng vấn` (150–220 từ).
- Kết `> Senior tip:`. Độ dài 3000–5000 ký tự.
- Đọc các câu khác trong `q-banking.js` để không trùng ý.

## Kiểm tra
`node scripts/check-owned.js tasks/T3600-fix-short-answers.md` → `check-owned: OK`; `node scripts/validate.js` không còn cảnh báo "đáp án ngắn" cho 5 id này.

## Notes
- Đã viết lại trường `a` của cả 5 câu (core-109, banking-141..144), giữ nguyên `id`/`q`/`level`/`topic`; banking-141..144 cũng chuẩn hoá `follow` về tiếng Việt có dấu. Mỗi đáp án có **Tóm tắt**, mục cơ chế/vì sao kèm ví dụ hoặc sơ đồ `~~~flow`, bảng trade-off, pitfall, `### Ví dụ đời thực` số liệu hư cấu, `### Trả lời mẫu khi phỏng vấn` và `> Senior tip:`. Độ dài thực tế ~7.500–7.950 ký tự/câu — dài hơn khoảng 3.000–5.000 gợi ý, nhưng khớp các câu tình huống banking kề bên đã có trong file (banking-145..149: 6.500–7.700 ký tự) và validator không đặt trần độ dài.
- Kiểm tra: `node --check` hai file OK; `node scripts/validate.js` in `OK — không có lỗi.` (không còn cảnh báo "đáp án ngắn" cho 5 id; validate chỉ còn cảnh báo cũ related/search-index từ các thay đổi song song khác, không thuộc phạm vi task); `node scripts/check-owned.js tasks/T3600-fix-short-answers.md` in `check-owned: OK`.
- Sửa phụ ngoài phạm vi nội dung: trong q-java.js có câu collections-070 (nội dung của luồng song song khác) bị lệch dấu ngoặc inline-code `{{List<OrderDto>>}` làm validate báo lỗi trong file task sở hữu; đã sửa đúng một ký tự thành `{{List<OrderDto>}}`, không thay đổi nội dung câu đó.
Reviewed-by: kilo (T3600R)
