# T4842R — Fact-check nội dung mới của T4842

Status: DONE
Agent: opencode
Owns: `js/data/lessons-sysadmin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4842 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review kiến thức của nội dung mới `lesson-sysadmin-007 → 009` (diff HEAD), chỉ sửa lỗi kỹ thuật/chính tả rõ ràng, không đổi văn phong/độ dài/bố cục/thêm nội dung.

- `lesson-sysadmin-007`:
  - Sửa mô tả REJECT: "trả ICMP/TTL exceeded" là sai (TTL exceeded là ICMP time do router hết TTL, không phải phản hồi mặc định của REJECT). Thành "trả ICMP ... thường port/host unreachable".
  - Sửa số: 10.0.0.0/8 là 16.777.216 địa chỉ, không phải "16.777.216 host"; viết rõ 16.777.214 host khả dụng (trừ network/broadcast).
  - Sửa chính tả: "đynamic" → "động"; "nhiều porta" → "nhiều cổng".
- `lesson-sysadmin-008`:
  - Sửa lặp từ/ cụm sai: "EDR/EDR-style endpoint" → "EDR endpoint".
- `lesson-sysadmin-009`:
  - Sửa lặp từ tiêu đề tóm tắt: "Giám sát giám sát (monitoring)" → "Giám sát (monitoring)".
  - Sửa lỗi kỹ thuật `keep_firing_for`: đây là field của **Prometheus alerting rule** (không phải Alertmanager). Đã tách khỏi danh sách cấu hình Alertmanager (group_wait/group_interval/repeat_interval/inhibit_rules/silence) và sửa 2 chỗ còn lại ở phần trạng thái/trả lời mẫu để nói rõ "rule Prometheus / grouping ở Alertmanager".

Kiểm tra (sau khi sửa): `node --check` OK; `node scripts/test-lessons.js` → 890/890 (787 bài học); `node scripts/validate.js` → OK — không có lỗi; `node scripts/check-owned.js tasks/T4842R-review.md` → OK; `node scripts/check-links.mjs lessons-sysadmin.js` → 15 link, 0 hỏng. Không commit, không sửa file ngoài `js/data/lessons-sysadmin.js` và task file này.
