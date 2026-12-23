# T4266 — 8 câu behavioral (lead): dẫn dắt team và tổ chức áp dụng AI

Status: DONE
Agent: kilo
After: T2981
Owns: `js/data/q-soft.js`

## Việc cần làm
Thêm 8 câu topic `behavioral`, id tiếp theo sau behavioral lớn nhất (hiện behavioral-148 → 149..156), cuối `js/data/q-soft.js`. Level: 2 senior, 6 lead. Câu hỏi phỏng vấn thật:
1. Sếp yêu cầu "dùng AI tăng 30% năng suất trong quý". Bạn phản hồi và lập kế hoạch thế nào?
2. Bạn đo ROI của việc dùng AI trong team ra sao mà không khuyến khích sai hành vi (PR to, số dòng code)?
3. Một senior trong team phản đối dùng AI, một junior lạm dụng AI không hiểu code. Bạn xử lý cả hai thế nào?
4. Junior thời AI: bạn kèm cặp để họ vẫn xây được nền tảng thế nào?
5. Phỏng vấn tuyển dụng khi ứng viên có AI: bạn thiết kế lại vòng kỹ thuật thế nào?
6. Sự cố production do code AI sinh lọt review: bạn làm postmortem và thay đổi quy trình gì (không đổ lỗi)?
7. Thuyết phục bộ phận bảo mật/tuân thủ ngân hàng cho phép dùng AI coding assistant: lập luận và biện pháp kiểm soát.
8. Kể lần bạn quyết định KHÔNG dùng AI cho một việc — vì sao và kết quả?
Mỗi đáp án theo AGENTS.md mục 6 (Tóm tắt, ### đi sâu, ### Ví dụ đời thực có số liệu, ### Trả lời mẫu khi phỏng vấn 150–220 từ, > Senior tip:), 3000–5000 ký tự, follow 2–3, tags có 'AI' và 'leadership'.

## Luật chung
- Đọc AGENTS.md (mục 4–6 và mục riêng của loại nội dung bên dưới) + bài mẫu được chỉ định. Chỉ sửa file Owns, chỉ THÊM, không sửa mục đã có. Không commit.
- Công ty/nhân vật HƯ CẤU. Không gắn `seen`. Không bịa tính năng/giá của sản phẩm AI cụ thể; nói ở mức nguyên lý khi không chắc. `refs` chỉ khi đã chạy `node scripts/check-links.mjs`.
- Không trùng nội dung đã có: grep q-ai.js (ai-193..200 về quy trình dùng AI coding assistant), q-soft.js (behavioral-141..148), lessons-ai.js trước khi viết.

## Nghiệm thu
`node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4266-auto-q-soft-ai-adoption-lead.md` → OK. Xong: `Status: DONE` + Notes.

## Notes
- Đã có sẵn 8 câu behavioral-149..156 trong q-soft.js (từ lần chạy trước). check-owned OK.
Reviewed-by: kilo (T4266R)
