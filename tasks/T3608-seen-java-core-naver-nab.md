# T3608 — seen-only: ArrayList vs LinkedList, Stream (Naver, NAB 2025)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
After: T3460R
Nguồn: bài kể phỏng vấn Naver và NAB (Viblo, 20/05/2025).
Chỉ gắn nhãn `seen` (AGENTS.md mục 13) cho câu có sẵn: **KHÔNG viết câu mới, KHÔNG sửa bất kỳ nội dung nào khác** (q, a, follow, tags…). Chèn đúng một dòng `seen: [...]` vào mỗi object được liệt kê (ngay sau dòng `follow`/`tags`/`refs` cuối cùng, trước `}` đóng object; nếu object đã có `seen` thì thêm phần tử vào mảng, tối đa 5). Không đổi tên công ty, không đoán, URL đã được kiểm tra mở được.

- `collections-003` (ArrayList vs LinkedList): `seen: [{ company: 'Naver', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]`
- `modern-001` (Stream lazy evaluation): `seen: [{ company: 'NAB', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]` (NAB: Java 8 có gì mới, stream hoạt động thế nào)

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau, số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).

## Nghiệm thu
`node --check js/data/q-java.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3608-seen-java-core-naver-nab.md` → `check-owned: OK`. `git diff` chỉ được thấy các dòng `seen` thêm vào. KHÔNG commit. Ghi Status: DONE vào dòng đầu file.

## Notes
Reviewed-by: kilo (T3608R)
