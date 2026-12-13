# T3605 — seen-only: Saga / event-driven (NAB 2025)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Nguồn: bài kể quy trình nhận offer Senior Backend tại NAB (Viblo, 05/06/2025): vòng 3 với hai engineering manager (tiếng Anh) hỏi system design nâng cao gồm kiến trúc microservices, Saga pattern, event-driven và commit log.
Chỉ gắn nhãn `seen` (AGENTS.md mục 13) cho câu có sẵn: **KHÔNG viết câu mới, KHÔNG sửa bất kỳ nội dung nào khác** (q, a, follow, tags…). Chèn đúng một dòng `seen: [...]` vào mỗi object được liệt kê (ngay sau dòng `follow`/`tags`/`refs` cuối cùng, trước `}` đóng object; nếu object đã có `seen` thì thêm phần tử vào mảng, tối đa 5). Không đổi tên công ty, không đoán, URL đã được kiểm tra mở được.

- `microservices-004` (2PC vs Saga): `seen: [{ company: 'NAB', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phia-sau-offer-senior-tai-nab-la-ca-qua-trinh-ben-bi-WR5JR1Y04Gv' }]`

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau, số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).

## Nghiệm thu
`node --check js/data/q-microservices.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3605-seen-microservices-saga.md` → `check-owned: OK`. `git diff` chỉ được thấy các dòng `seen` thêm vào. KHÔNG commit. Ghi Status: DONE vào dòng đầu file.

## Notes
Reviewed-by: kilo (T3605R)
