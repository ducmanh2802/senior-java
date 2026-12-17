# T3956 — 8 câu OS/Network cho dev Java (CA-06)

Status: DONE
Agent: claude
Owns: `js/data/q-osnet.js`

Thêm 8 câu topic osnet: TCP TIME_WAIT khi gọi HTTP nhiều, connection pool vs keep-alive, DNS cache trong JVM, chi phí TLS handshake, giới hạn file descriptor, epoll/NIO, page cache và mmap, cgroup memory/CPU ảnh hưởng JVM trong container. Đọc docs/drafts/plan-v5/seen-map-1.md để ưu tiên câu hay gặp. Không trùng câu có sẵn.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes
Claude làm (2026-12-18). Spec gốc trùng câu có sẵn (TIME_WAIT 002/033, keep-alive 003, DNS JVM 015, TLS 014, fd 009, epoll 027, page cache 025, cgroup 029) nên đổi sang 8 chủ đề OS/mạng nền tảng chưa có: osnet-042 mutex/semaphore/spinlock, 043 IPC, 044 CFS/priority, 045 fork/COW, 046 OSI, 047 CIDR, 048 signal/graceful shutdown, 049 socket/5-tuple.
