# T3606 — seen-only: Spring bean lifecycle, N+1, index/query plan (Naver, NAB 2025)

Status: DONE
Agent: (free)
Owns: `js/data/q-spring-data.js`
Nguồn: bài kể phỏng vấn Naver và NAB của một backend engineer (Viblo, 20/05/2025).
Chỉ gắn nhãn `seen` (AGENTS.md mục 13) cho câu có sẵn: **KHÔNG viết câu mới, KHÔNG sửa bất kỳ nội dung nào khác** (q, a, follow, tags…). Chèn đúng một dòng `seen: [...]` vào mỗi object được liệt kê (ngay sau dòng `follow`/`tags`/`refs` cuối cùng, trước `}` đóng object; nếu object đã có `seen` thì thêm phần tử vào mảng, tối đa 5). Không đổi tên công ty, không đoán, URL đã được kiểm tra mở được.

- `spring-039` (vòng đời bean): `seen: [{ company: 'Naver', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]` (Naver technical 1: bean lifecycle, cách transaction hoạt động)
- `jpa-001` (N+1 query): `seen: [{ company: 'Naver', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]` (Naver technical 2: N+1 problem, JPA)
- `db-001` (B-tree/composite/covering index): `seen: [{ company: 'Naver', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }, { company: 'NAB', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]` (cả hai: index là gì, có mấy loại, dùng sao cho hiệu quả)
- `db-003` (EXPLAIN ANALYZE, query plan): `seen: [{ company: 'NAB', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]` (NAB: so sánh cách tối ưu query, query plan)

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau, số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).

## Nghiệm thu
`node --check js/data/q-spring-data.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3606-seen-spring-data-naver-nab.md` → `check-owned: OK`. `git diff` chỉ được thấy các dòng `seen` thêm vào. KHÔNG commit. Ghi Status: DONE vào dòng đầu file.

## Notes
- Đã gắn `seen` đúng spec cho 4 câu trong `js/data/q-spring-data.js` (chỉ thêm dòng `seen` sau `tags`, thêm dấu phẩy ở `tags`): `spring-039` (Naver 2025 technical), `jpa-001` (Naver 2025 technical), `db-001` (Naver + NAB 2025 technical), `db-003` (NAB 2025 technical). Không sửa q/a/follow/tags, không thêm câu mới (đếm id trước/sau: 353 = 353).
- Kiểm tra: `node --check js/data/q-spring-data.js` OK; `node scripts/build-light-index.js` + `node scripts/validate.js` → `OK — không có lỗi.` (cảnh báo related/search index cũ là có sẵn từ thay đổi của task khác trong worktree, ngoài phạm vi); `node scripts/check-owned.js tasks/T3606-seen-spring-data-naver-nab.md` → `check-owned: OK`. `git diff -- js/data/q-spring-data.js` chỉ thấy 4 dòng `seen` thêm (kèm dấu phẩy ở dòng `tags` tương ứng). Không commit.

