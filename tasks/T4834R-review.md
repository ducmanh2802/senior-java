# T4834R — Fact-check nội dung mới của T4834

Status: DONE
Agent: opencode
Owns: `js/data/q-sysadmin.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4834 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

validate: `OK — không có lỗi`; `check-owned: OK (js/data/q-sysadmin.js)`; `node --check` OK. Chỉ sửa `js/data/q-sysadmin.js` (file owned) và chạy `build-light-index` theo quy luật; không commit/push.

- sysadmin-001: không có lỗi kỹ thuật.
- sysadmin-002: sửa cơ chế: "systemctl status cho thấy unit active" → unit đang auto-restart là "activating (auto-restart)" (trùng với mô tả lỗi trước đó).
- sysadmin-003: sửa flag bịa: `resize2fs -L +500G` không tồn tại (resize2fs nhận size là đối số vị trí; `-L` là của `lvextend`) → mô tả đúng.
- sysadmin-004: sửa `systemctl reload sshd` → nêu RHEL (`sshd`) và Ubuntu (`ssh`); sửa đoạn SSH certificate còn dở/"?" (CA user ký public key của user; client trình bày `alice-cert.pub` cạnh khóa) và bỏ câu sai "IdentityFile trỏ tới certificate".
- sysadmin-005: sửa số liệu không khớp (200 RHEL + 50 Ubuntu = 250 nhưng ghi inventory 230/220-230) → thống nhất 200 server: 150 web/app + 50 DB/batch, 12 máy chưa trong inventory được quét vào, 190/200 patch, 10 còn chờ.
- sysadmin-006: sửa markup inline code sai `{{/ -m}}`/`{{/ -x}}` → `{{iostat -m}}`/`{{iostat -x}}`.
- sysadmin-007: sửa `{{^X}}` → `{{x}}` (state `x` = falseticker; `^X` không tồn tại); sửa RTC "bộ nhớ không mất điện" → đồng hồ CMOS/RTC có pin dự phòng.
- sysadmin-008: sửa ví dụ `--tags common` với `import_role` không tag → thêm `tags: common`; sửa flag bịa `--serial` (`ansible-playbook` không có cờ này) → bỏ `--serial`, giữ `--forks`; giải thích batch size bằng `serial` trong play.

Lưu ý: validate từng báo lỗi fence tạm ở `js/data/lessons-sysadmin.js` (file khác task, do agent khác đang sửa); không sửa file đó. Validate cuối cùng OK. Cảnh báo còn lại (`path.js`, `assess`, `steps`, `related-index.js`, `search-index.js`) là lỗi/thông tin trước đó hoặc chỉ-index cũ, không phải lỗi của file owned; không sửa ngoài file owned. File owned là câu hỏi, không có bài học, nên `node scripts/test-lessons.js` không áp dụng.
