# T3654 — Sửa lỗi banking-011 (làm tròn VND) và banking-121 (từ rác, list hỏng)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`

Review nội dung (2026-12-14):
1. **banking-011**: làm tròn VND về 2 chữ số thập phân ("493.150.68"). SAI: VND không có đơn vị lẻ, setScale(0, RoundingMode...) và nêu quy tắc làm tròn phí/lãi (HALF_UP vs HALF_EVEN, làm tròn ở bước nào). Thống nhất dấu phân cách hàng nghìn, sửa typo ("trong gian", "tron"). Sơ đồ seq: khai báo actor "Khách" trong actors hoặc đổi đúng tên actor đã khai báo.
2. **banking-121**: bỏ từ rác "lực operation" (3 chỗ), sửa list hỏng dạng "+- ", viết lại đoạn logic cut-off cho mạch lạc (giao dịch trước/sau giờ cut-off được hạch toán ngày nào, xử lý thế nào).

## Luật
- Đọc AGENTS.md (mục 4–6; mục 5 markup: không backtick, không ký hiệu đô-la + ngoặc nhọn trong template literal).
- Task sửa lỗi: được sửa nội dung có sẵn của ĐÚNG các id nêu trên; không xoá mục, không đổi id, số mục trước/sau bằng nhau. Đọc bằng `node scripts/qtool.js show <file> <id>`, KHÔNG đọc cả file.
- Chỉ sửa chỗ sai và phần bị kéo theo (ví dụ đời thực, trả lời mẫu dựa trên nhận định sai). Không chắc thì viết ở mức nguyên lý, bỏ chi tiết.
- Không commit.

## Nghiệm thu
`node --check` file; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file task này>` → OK.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa`.

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-011 | Làm tròn VND về 2 chữ số thập phân (setScale(2)), ví dụ sai "493.150.68" | Sửa về setScale(0) làm tròn số nguyên, ví dụ đúng "493.151 VND" |
| banking-011 | Thiếu quy tắc làm tròn HALF_UP vs HALF_EVEN, không rõ làm tròn ở bước nào | Thêm giải thích: chỉ làm tròn 1 lần ở bước cuối, nêu rõ HALF_UP phổ biến, HALF_EVEN dùng một số hợp đồng |
| banking-011 | Typo "trong gian" (trung gian), "làm tròn tron" (làm tròn tròn) | Sửa thành "trung gian", "làm tròn tròn" |
| banking-011 | Sơ đồ seq thiếu actor "Khách" trong khai báo actors | Thêm "Khách" vào actors: `actors: App | Tính lãi | CSDL | Khách` |
| banking-011 | Backticks trong template literal cho inline code (`setScale...`) | Thay bằng {{setScale...}} theo chuẩn markup |
| banking-121 | Từ rác "lực operation" lặp 3 lần | Thay bằng "đội vận hành" |
| banking-121 | List hỏng dạng "+- " | Sửa thành list chuẩn "- " |
| banking-121 | Logic cut-off chưa mạch lạc | Viết lại 4 nhóm giao dịch rõ ràng: trước cut-off cũ, giữa 2 cut-off, sau cut-off mới, core chưa phản hồi |
Reviewed-by: kilo (T3654R)
