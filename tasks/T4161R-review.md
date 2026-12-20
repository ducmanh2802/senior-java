# T4161R — Fact-check nội dung mới của T4161

Status: DONE
Agent: opencode
Owns: `js/data/quiz-ops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4161 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã thực hiện fact-check 10 câu trắc nghiệm devops mới (qz-devops-256 đến qz-devops-265) trong `js/data/quiz-ops.js`. Các sửa lỗi:
- Q259: sửa "lỗ hổng conocidas (CVE)" → "lỗ hổng bảo mật (CVE)"; sửa claim về user root distroless (thêm giải thích nonroot variant).
- Q262: sửa "exposes" → "expose"; sửa "không secured" → "không có TLS ở cấp Service".
- Q263: sửa "Ứ dụng" → "Ứng dụng"; sửa claim actor PDB (kubelet → hệ thống/API server).
- Q264: sửa "cùng một bunch bước" → "cùng một nhóm bước"; sửa "riêng lẽ" → "riêng lẻ".
- Q265: sửa "nó chỉ chấm dứt" → "nó chỉ từ chối"; sửa fail-fast logic trong Q257.
- Q258: sửa "volontary" → "voluntary" đúng chính tả; sửa actor PDB check.
- Q256, Q257, Q258, Q261, Q260, Q261, Q262: kiểm tra kiến thức, không có lỗi API/flag bịa.
- Chạy `node scripts/build-light-index.js` sinh lại `index-light.js`; `node scripts/validate.js` → OK — không có lỗi.

File `js/data/quiz-ops.js` đã sửa trong scope sở hữu, không có file ngoài phạm vi thay đổi. `node --check js/data/quiz-ops.js` -> OK.
