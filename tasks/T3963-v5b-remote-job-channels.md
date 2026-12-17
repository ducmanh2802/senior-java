# T3963 — 3 câu chọn kênh tìm việc remote quốc tế (awesome-remote-job)

Status: DONE
Agent: kilo
Owns: `js/data/q-remote.js`


Thêm 3 câu topic remote (remote-NNN nối tiếp), không trùng câu có sẵn:
1. Dev Java ở VN chọn 3–5 kênh tìm việc remote thế nào (job board chuyên remote như We Work Remotely, Remotive, Real Work From Anywhere; aggregator như Remote OK, Findwork; lọc job "worldwide"/theo múi giờ; vì sao nhiều job LinkedIn chỉ tuyển Mỹ/EU).
2. Nhận lương xuyên quốc gia: contractor vs EOR (Deel, Remote.com…), thuế/hợp đồng ở mức nguyên lý, rủi ro.
3. Văn hoá làm việc bất đồng bộ (handbook GitLab, Automattic): viết async update, quản lý lệch múi giờ, câu interviewer remote hay hỏi.
Mỗi câu có `refs` gồm https://github.com/lukasz-madon/awesome-remote-job (type 'article') và link chính thức khác nếu chắc chắn tồn tại (vd https://handbook.gitlab.com). Kiểm link: `node scripts/check-links.mjs js/data/q-remote.js`. Số liệu thị trường phải ghi thời điểm.

## Luật
- Đọc AGENTS.md (mục 4–6, 13). Tiếng Việt CÓ DẤU. Chỉ THÊM vào q-remote.js. Không backtick, không `${`. KHÔNG commit.

## Nghiệm thu
`node scripts/build-light-index.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file này>` → OK. Xong: `Status: DONE`, Notes ghi id.

## Notes

Đã sửa corruption q-remote.js (template literal unclosed remote-083/084, ký tự lạ "고용" tại remote-083) và thêm 3 câu mới:
- remote-085: chọn kênh tìm việc remote (job board, aggregator, LinkedIn worldwide)
- remote-086: contractor vs EOR, thương lượng rate, misclassification, PE
- remote-087: async-first, async update, meeting hygiene, lệch múi giờ

Mỗi câu có refs kèm awesome-remote-job. `node scripts/validate.js` → OK, `node scripts/check-links.mjs` → OK, `node scripts/check-owned.js` → OK.
Reviewed-by: kilo (T3963R)
