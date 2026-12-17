# T3984 — 15 câu trắc nghiệm OS + mạng mức mid (kiểu vòng test tập đoàn lớn)

Status: DONE
Agent: kilo
Owns: `js/data/quiz-osnet.js`

Thêm 15 câu (level mid, vài câu senior): process vs thread, context switch, deadlock điều kiện Coffman, virtual memory/page fault, file descriptor, TCP vs UDP, 3-way handshake, TIME_WAIT, DNS, HTTP/1.1 vs 2, TLS handshake cơ bản, subnet/CIDR tính số host, NAT, load balancer L4/L7. Đọc câu có sẵn để không trùng. Có 2–3 câu multi (Chọn 2). explain nói vì sao từng phương án sai.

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

Đã thêm 15 câu qz-osnet-061..075 vào js/data/quiz-osnet.js (3 multi: 063, 066, 075; 12 single, chủ yếu mid, 5 senior). Chủ đề: process/thread, context switch, Coffman, page fault/virtual memory, file descriptor, TCP/UDP, 3-way handshake, TIME_WAIT/CLOSE_WAIT, DNS record/TTL, HTTP/1.1 vs HTTP/2, TLS Finished, CIDR /26 và /27, NAT/PAT, L4 vs L7.

Đã chạy: node --check, node scripts/build-light-index.js, node scripts/validate.js -> OK — không có lỗi., node scripts/check-owned.js tasks/T3984-v5d-quiz-osnet-mid.md -> check-owned: OK. Không commit.
Reviewed-by: kilo (T3984R)
