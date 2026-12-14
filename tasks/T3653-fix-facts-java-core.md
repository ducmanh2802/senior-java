# T3653 — Sửa lỗi core-072 (String pool / intern tự mâu thuẫn)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
After: T3649

Review nội dung (2026-12-14): **core-072** Tóm tắt nói chuỗi intern "không được xoá, có thể OOM" nhưng mục Cơ chế lại nói có thể bị GC: tự mâu thuẫn. Đúng: từ Java 7 String pool nằm trên heap; entry trong StringTable được GC khi không còn tham chiếu mạnh (intern hàng loạt chuỗi khác nhau vẫn có thể làm StringTable phình, tốn CPU/bộ nhớ, -XX:StringTableSize). Tách rõ String Deduplication của G1 (-XX:+UseStringDeduplication, dùng chung mảng byte, khác intern). Sửa cho nhất quán toàn bài.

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
| --- | --- | --- |
| core-072 | Tóm tắt nói chuỗi intern "không được xoá, có thể OOM" nhưng mục Cơ chế nói có thể bị GC (mâu thuẫn); các câu "string table tăng không hạn chế, bộ nhớ không giải phóng, có thể OOM" và "string table không được xóa" sai về việc entry có thể bị GC khi không còn tham chiếu mạnh và string table có thể phình (giới hạn qua -XX:StringTableSize) | Đã sửa Tóm tắt, mục Cơ chế (Java 7+: string pool ở heap, entry trong string table được GC khi không còn tham chiếu mạnh; phân biệt String Deduplication của G1 (-XX:+UseStringDeduplication, dùng chung mảng byte, khác intern), Ví dụ thực tế, Trả lời mẫu và Senior tip; dùng intern() chỉ cho chuỗi lặp lại nhiều lần và ngắn |
Reviewed-by: kilo (T3653R)
