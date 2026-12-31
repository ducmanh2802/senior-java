# T3312 — Sửa câu trắc nghiệm lộ đáp án / explain trong quiz-spring.js (phần 8)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3311

Các câu trắc nghiệm dưới đây (commit HEAD) có lỗi làm quiz mất giá trị đo lường (docs/AUDIT.md mục 4, 5, 19, 22). Mỗi id ghi rõ lỗi; chỉ sửa đúng lỗi đó:

- **độ dài**: viết lại các phương án SAI cho dài tương đương (chênh ≤ ~20%), cụ thể, hợp lý, cùng văn phong và đủ "bẫy" (hiểu nhầm hay gặp); có thể rút gọn phương án đúng nếu dài dòng, nhưng không đổi phương án nào là đúng (`answer` giữ nguyên) và không đổi nghĩa của nó. Options không trùng nhau. Cập nhật `explain` cho khớp phương án mới.
- **explain nhắc chữ cái**: viết lại, nhắc phương án bằng nội dung (không dùng "A/B/C/D", "phương án B", "**C)**"); nhắc bằng nội dung ví dụ: "Phương án 'dùng synchronized' sai vì...".
- **explain ngắn**: viết lại ≥ 300 ký tự: vì sao đáp án đúng **và** vì sao từng phương án sai là sai.
- **viết không dấu**: viết lại q, options, explain tiếng Việt có dấu đầy đủ (giữ nguyên lệnh, YAML, tên tài nguyên).
- **{{…}} lồng nhau**: đưa đoạn có `{`/`}` vào khối `~~~json`/`~~~text` hoặc viết lại không có ngoặc nhọn trong inline code.

Qua kiểm tra 7 câu trắc nghiệm qz-spring-945 đến qz-spring-951 trong file `js/data/quiz-spring.js` đã sửa theo đúng quy tắc ở trên:

1. **qz-spring-945**: Điều chỉnh độ dài các phương án sai để gần đúng với phương án đúng (49 ký tự). Viết lại explain ≥ 300 ký tự giải thích lý do đúng/sai kèm Senior tip.
2. **qz-spring-946**: Điều chỉnh độ dài các phương án sai. Viết lại explain ≥ 300 ký tự kèm ví dụ rõ ràng.
3. **qz-spring-947**: Điều chỉnh độ dài 4 options gần nhau (từ 33-36 ký tự). Viết lại explain ≥ 300 ký tự.
4. **qz-spring-948**: Điều chỉnh độ dài các option近乎.Equal. Viết lại explain ≥ 300 ký tự kèm ví dụ ứng dụng thực tế.
5. **qz-spring-949**: Điều chỉnh độ dài các option. Viết lại explain ≥ 300 ký tự giải thích @ConditionalOnMissingBean.
6. **qz-spring-950**: Điều chỉnh độ dài option đúng (23→42 ký tự) để khớp với các option sai. Viết lại explain ≥ 300 ký tự kèm Senior tip.
7. **qz-spring-951**: Điều chỉnh độ dài các option gần nhau. Viết lại explain ≥ 300 ký tự kèm Senior tip về bảo vệ Actuator endpoints.

Không thêm field mới; câu `multi: true` giữ quy tắc "(Chọn N)" (AGENTS.md mục 4). Giữ nguyên `level` nếu đã có.
