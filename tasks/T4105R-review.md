# T4105R — Fact-check nội dung mới của T4105

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

## Notes

Reviewed toàn bộ diff mới (7 hunk) trong `js/data/q-spring-data.js` (Redis Cluster, audit trigger/EntityListeners/Envers, Redis GEO dispatch, Redis vs PostgreSQL durability, cache fail-over/fail-closed, composite index, N+1 query).

- Kỹ thuật: không có lỗi (CRC16/16384 slot, MOVED redirect, hash tag, resharding online, Gossip failover; trigger không bị bỏ qua bởi native SQL; @EntityListeners bị bỏ qua bởi bulk/native → "lỗ hổng audit"; Envers chỉ qua Hibernate; WAIT chỉ chờ replica nhận vào memory không fsync; appendfsync/min-replicas-to-write/min-replicas-max-lag/noeviction; B-tree O(log n), index hàm cột bị mất; N+1 sửa bằng JOIN + index khóa ngoại + không SELECT *; JOIN FETCH/@EntityGraph/@BatchSize/DTO cho JPA).
- Markup: dùng `{{code}}`, không có backtick/`${` trong template literal → `node --check` OK.
- Ngôn ngữ: văn bản tiếng Việt, thuật ngữ kỹ thuật tiếng Anh, không có câu tiếng Anh lẫn vào.
- Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không chỉnh văn phong.

`node scripts/check-owned.js tasks/T4105R-review.md` → `check-owned: OK`. `node scripts/validate.js`: lỗi còn lại nằm ở file không sở hữu (lessons-modern.js, path.js, index-light.js cũ, related-index.js cũ, search-index.js cũ) — do công việc song song khác, không phải do file T4105R, không được sửa theo luật 3.
