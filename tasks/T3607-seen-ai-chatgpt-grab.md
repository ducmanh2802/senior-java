# T3607 — seen-only: dùng AI/ChatGPT hỗ trợ viết code (Grab 2025)

Status: DONE
Agent: (free)
Owns: `js/data/q-ai.js`
Nguồn: bài kể quá trình ứng tuyển Grab (Viblo, 17/10/2025; vị trí thiên frontend/junior): vòng technical có câu thưởng 'Cách bạn dùng ChatGPT để hỗ trợ viết code hiệu quả?'.
Chỉ gắn nhãn `seen` (AGENTS.md mục 13) cho câu có sẵn: **KHÔNG viết câu mới, KHÔNG sửa bất kỳ nội dung nào khác** (q, a, follow, tags…). Chèn đúng một dòng `seen: [...]` vào mỗi object được liệt kê (ngay sau dòng `follow`/`tags`/`refs` cuối cùng, trước `}` đóng object; nếu object đã có `seen` thì thêm phần tử vào mảng, tối đa 5). Không đổi tên công ty, không đoán, URL đã được kiểm tra mở được.

- `ai-011` (dùng AI coding assistant trong team): `seen: [{ company: 'Grab', year: 2025, round: 'technical', url: 'https://viblo.asia/p/rao-can-nao-khi-dau-offer-nhung-van-khong-the-gia-nhap-grab-AWVpXXpYV05' }]`

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau, số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).

## Nghiệm thu
`node --check js/data/q-ai.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3607-seen-ai-chatgpt-grab.md` → `check-owned: OK`. `git diff` chỉ được thấy các dòng `seen` thêm vào. KHÔNG commit. Ghi Status: DONE vào dòng đầu file.

## Notes

- Đã gắn `seen` Grab 2025 (technical, Viblo) cho `ai-011` trong `js/data/q-ai.js`; không thêm/sửa câu hỏi nào khác. Đếm id trước/sau: 174 = 174.
- Đã chạy `node --check js/data/q-ai.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` (OK — không có lỗi), `node scripts/check-owned.js tasks/T3607-seen-ai-chatgpt-grab.md` → `check-owned: OK`. `git diff HEAD -- js/data/q-ai.js` chỉ thấy dòng `seen` thêm vào ai-011.
Reviewed-by: kilo (T3607R)
