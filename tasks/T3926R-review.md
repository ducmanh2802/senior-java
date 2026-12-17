# T3926R — Fact-check nội dung mới của T3926

Status: DONE
Agent: opencode
Owns: `js/data/q-system-design.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3926 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- architecture-034: câu trả lời mẫu viết "node đó chiếm 68% key" nhưng kịch bản cùng file nói node-3 giữ 67% key → đã chỉnh về 67% để nhất quán với kịch bản.
- Review các câu trả lời mẫu mới của T3926 (architecture-032 Raft/etcd/KRaft, architecture-033 clock/Lamport/vector clock, architecture-034 consistent hashing): đúng kỹ thuật (quorum=2, RequestVote/AppendEntries, leader completeness, election timeout < jitter, KRaft controller quorum tách biệt data broker; Lamport L=max(L,t)+1, chiều ngược lại sai, vector clock so sánh V<=W; modulo remap ~100%, consistent hashing ~1/(N+1), vnode, Redis Cluster 16384 slot). Không có lỗi kiến thức, markup, hoặc từ nước ngoài lẫn vào ("nh jumped" ở bản HEAD đã được T3926 sửa thành "bước nhảy do NTP"). Nội dung HEAD không được đụng.
