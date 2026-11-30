# T3021R — Fact-check nội dung mới của T3021

Status: DONE
Agent: opencode
Owns: `js/data/path.js`, `js/views/path.js`, `css/views/path.css`, `scripts/videos-verified.js`, `scripts/check-path-media.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3021 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Review T3021 (nội dung đã commit ở HEAD, f05a45c6) trên file sở hữu: js/data/path.js, js/views/path.js, css/views/path.css, scripts/videos-verified.js, scripts/check-path-media.js.

- check-path-media.js: OK — 25 chặng, 88 video, 77 bài đọc. Mọi video id có trong scripts/videos-verified.js, note ≤ 160 ký tự, không trùng lặp trong cùng chặng; reads 2–4, url https, title/source không rỗng, không chứa [ ].
- node --check js/data/path.js và js/views/path.js: OK (không lỗi cú pháp).
- Kiến thức: KHÔNG tìm thấy lỗi kỹ thuật (API/flag bịa, sai cơ chế, số liệu vô căn cứ), KHÔNG lỗi markup, KHÔNG chữ nước ngoài lẫn vào. Các note mô tả video/chỉ dẫn đọc phù hợp chủ đề chặng (Java 17/21, Spring Boot 3, Hibernate 6, PostgreSQL 15, Kafka, Docker, K8s, Terraform, GitOps, observability…). Không chỉnh văn phong/độ dài/bố cục theo chỉ dẫn.
- validate.js: CHƯA OK, nhưng KHÔNG do lỗi của T3021. Các lỗi nằm ở file KHÔNG sở hữu bởi task này (luật 3, không tự sửa):
  * q-security.js, lessons-security.js: lỗi cú pháp đã commit → các bài/security-question không nạp → path.js báo path-08 lesson-security-001..011, security-001/002 và pf-08 security-025/026/028 "không tồn tại" (thực ra id có trong nguồn, chỉ không nạp được).
  * Thêm: q-soft.js trùng id testing-096/097/098; lessons-jvm/jsvm, lessons-testing, lessons-banking, projects.js có lỗi liên quan/id; index-light.js cũ (do tác nhân khác sửa).
  * Đề xuất: integrator sửa q-security.js/lessons-security.js cú pháp rồi chạy lại validate + build-light-index.

Không có lỗi kiến thức cần sửa trong nội dung T3021 → xong.
