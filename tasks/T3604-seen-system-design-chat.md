# T3604 — seen-only: thiết kế hệ thống chat kiểu WhatsApp (Grab 2025)

Status: DONE
Agent: (free)
Owns: `js/data/q-system-design.js`
Nguồn: bài hành trình vào Grab của một backend engineer (Viblo, 04/04/2025): vòng System Design đầu tiên bị hỏi nguyên văn 'thiết kế một hệ thống chat giống như WhatsApp'.
Chỉ gắn nhãn `seen` (AGENTS.md mục 13) cho câu có sẵn: **KHÔNG viết câu mới, KHÔNG sửa bất kỳ nội dung nào khác** (q, a, follow, tags…). Chèn đúng một dòng `seen: [...]` vào mỗi object được liệt kê (ngay sau dòng `follow`/`tags`/`refs` cuối cùng, trước `}` đóng object; nếu object đã có `seen` thì thêm phần tử vào mảng, tối đa 5). Không đổi tên công ty, không đoán, URL đã được kiểm tra mở được.

- `design-008` (Thiết kế hệ thống chat realtime): `seen: [{ company: 'Grab', year: 2025, round: 'system design', url: 'https://viblo.asia/p/lam-sao-de-anh-khai-co-duoc-vi-tri-backend-engineer-tai-grab-aNj4vke2J6r' }]`

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau, số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).

## Nghiệm thu
`node --check js/data/q-system-design.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3604-seen-system-design-chat.md` → `check-owned: OK`. `git diff` chỉ được thấy các dòng `seen` thêm vào. KHÔNG commit. Ghi Status: DONE vào dòng đầu file.

## Notes
Reviewed-by: kilo (T3604R)
