# T3652 — Sửa 3 lỗi kỹ thuật đã xác nhận: concurrency-078, jvm-102, jvm-097

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
After: T3650

Review nội dung (2026-12-14) phát hiện lỗi thật:
1. **concurrency-078** (nặng): đáp án nói CompletableFuture.anyOf "hoàn tất thành công với giá trị là exception, không ném". SAI: anyOf hoàn tất NGOẠI LỆ (join ném CompletionException) nếu future xong đầu tiên bị lỗi. Code firstSuccess kiểm instanceof Throwable vì thế không bao giờ chạy. Viết lại phần cơ chế, code (firstSuccess đúng: tự đếm lỗi, complete khi nhánh đầu thành công, completeExceptionally khi TẤT CẢ lỗi), ví dụ đời thực và trả lời mẫu cho khớp.
2. **jvm-102**: nói "Java 8u191+ hỗ trợ container nhưng mặc định tắt". SAI: -XX:+UseContainerSupport mặc định BẬT từ 8u191 (và JDK 10+). Trả lời mẫu chỉ ~80 từ: viết lại 150–220 từ.
3. **jvm-097**: JFR event streaming có từ JDK 14 (JEP 349), sửa chỗ ghi JDK 16. Lời khuyên "tránh jdk.ObjectAllocationSample" là ngược: event này (JDK 16+) được thiết kế nhẹ, có throttle, dùng được trên production. Bỏ từ rác ("vòng luân quy", "Suy luống"), gộp 2 mục Cơ chế bị lặp, viết lại trả lời mẫu 150–220 từ.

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
| concurrency-078 | anyOf không trả exception làm giá trị (không ném); thực tế nhánh đầu tiên lỗi khiến anyOf hoàn tất exceptional, join() ném CompletionException; code firstSuccess sửa (loại nhánh lỗi, đua tiếp) | Đã sửa: cơ chế anyOf, code firstSuccess đúng, ví dụ đời thực, trả lời mẫu |
| jvm-102 | UseContainerSupport mặc định BẬT từ 8u191 (không phải tắt) | Đã sửa: Pitfall, mẫu trả lời 150–220 từ |
| jvm-097 | Event streaming từ JDK 16 (không phải JDK 14); jdk.ObjectAllocationSample không phải bẫy để tránh (có từ JDK 16+, nhẹ, dùng được production); bỏ "vùng luân quy"/"Suy luột"; gộp Quy trình + Cơ chế (từng bước); trả lời mẫu 150–220 từ | Đã sửa: Cơ chế, Bẫy sampling, Lỗi hay gặp, Thuật ngữ, trả lời mẫu |
Reviewed-by: kilo (T3652R)
