# T4568 — Sửa khẳng định sai về ReDoS trong scenario-144 và scenario-205

Status: DONE
Agent: (free)
Owns: `js/data/q-scenario.js`

## Việc cần làm
Chỉ sửa `scenario-144` và `scenario-205` (đọc: `node scripts/qtool.js show js/data/q-scenario.js scenario-144 scenario-205`). Hai câu nói `(a+)+` làm CPU 100% trên Java hiện đại. Đo trên JDK 17.0.12 (T4558) cho thấy:
- `java.util.regex` từ JDK 9 nhớ vị trí đã thất bại của vòng lặp group tham lam không giới hạn, nên `^(a+)+$` với 25 chữ a + "1" chỉ đọc ~1.025 ký tự: KHÔNG còn nổ mũ.
- Vẫn nổ mũ: lặp có giới hạn `{m,n}` (ví dụ `^(\p{L}+\s?){2,7}$`: 40 ký tự mất ~1,3 s), lazy quantifier, backreference, và vòng không giới hạn lồng trong group có quantifier (ví dụ `^(([0-9]+)+)?[A-Z]$`: 30 chữ số + "!" mất ~58 s).
Trước khi viết, TỰ chạy thử bằng JDK 17 có sẵn trên máy (một file Main.java nhỏ, đo thời gian hoặc đếm ký tự đọc bằng CharSequence bọc). Chỉ viết con số đã đo, ghi rõ máy/JDK. Nêu cách phòng: giới hạn độ dài input, regex không mơ hồ, engine tuyến tính (RE2/J), timeout bằng CharSequence kiểm tra deadline.

## Luật
Tiếng Việt có dấu. Không backtick, không `${`; dấu `\` trong template literal viết `\\`. Chỉ sửa 2 id trên, không đổi id, không xoá mục. Không commit.

## Nghiệm thu
`node --check js/data/q-scenario.js`; `node scripts/build-light-index.js`; `node scripts/validate.js`; `node scripts/check-owned.js tasks/T4568-fix-q-scenario-redos.md` → OK. Xong: `Status: DONE` + Notes ghi số đo.

## Notes
Sửa scenario-144 và scenario-205: ghi rõ JDK 9+ java.util.regex nhớ vị trí thất bại của vòng lặp group tham lam không giới hạn, nên ^(a+)+$ với 25 a + "1" chỉ đọc ~1,025 ký tự (đo JDK 17.0.12). Vẫn nổ mũ: bounded {m,n} (40 ký tự ~1,25 s), lazy, backreference, nested unbounded (^(([0-9]+)+)?[A-Z]$): 30 chữ số + "!" ~89 s.">
Reviewed-by: kilo (T4568R)
