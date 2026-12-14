# T3593 — Đào sâu dự án (2/3): 6 câu tiếp theo vào js/data/q-scenario.js

Status: DONE
Agent: (free)
After: T3592
Owns: `js/data/q-scenario.js`

## Việc cần làm
Đọc **tasks/T3592-project-deepdive-1.md**: cùng định dạng, cùng cấu trúc đáp án 8 phần, cùng tag `'Đào sâu dự án'`, cùng cách kiểm tra. Đọc các câu đã có tag đó để không trùng ý; id nối tiếp.
6 loại dự án: Hệ thống API công khai / tích hợp đối tác (OAuth2, mTLS, rate limit, version API) — senior; Hệ thống thời gian thực (WebSocket/notification, push hàng triệu user) — senior; Di chuyển monolith sang microservice (strangler fig, tách DB) — lead; Hệ thống đặt chỗ / booking (chống double booking, lock, hold có thời hạn) — senior; Dự án dùng cloud AWS (ECS/EKS, RDS, SQS, chi phí, multi-AZ) — senior; Nội bộ doanh nghiệp CRUD nhiều form (người làm dự án 'bình thường' kể sao cho có chiều sâu) — mid.

## Kiểm tra
`node scripts/build-light-index.js`, `node scripts/validate.js` → OK.

## Notes
Thêm scenario-231..236 (API đối tác OAuth2/mTLS/rate limit — senior; WebSocket thời gian thực push — senior; monolith→microservice strangler fig — lead; booking chống double booking/hold — senior; AWS ECS/RDS/SQS/multi-AZ/chi phí — senior; CRUD nội bộ — mid), cùng định dạng 8 phần và tag 'Đào sâu dự án' như T3592, có đoạn giải thích thuật ngữ cho người mới. Đã chạy build-light-index.js, node --check OK, check-owned: OK. validate.js hiện chỉ còn lỗi ký tự lạ trong js/data/q-concurrency-jvm.js (file đang sửa dở bởi agent khác trong worktree dùng chung, không thuộc task này, HEAD không có lỗi đó) và cảnh báo related-index/search-index cũ do thêm câu hỏi mới.
Reviewed-by: kilo (T3593R)
