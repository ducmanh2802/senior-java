# T4623R — Fact-check nội dung mới của T4623

Status: DONE
Agent: opencode
Owns: `js/data/lessons-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4623 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Da review noi dung moi cua T4623 trong js/data/lessons-devops.js (lesson-devops-038, lesson-devops-039). Sua loi ky thuat theo tung id:

- lesson-devops-038: sua sai luan "Boot 3.3 plus" -> layered jar / jarmode=tools co tu Spring Boot 2.3, sua thanh "Tu Spring Boot 2.3". Bai tap da chuan: starter tra totalLayers (khong pass het 3 test), reference tra totalLayers - changedIndex (pass 3/3).
- lesson-devops-039: bai tap da chuan: starter tra toEvict (khong pass het), reference min(healthy - minAvailable, toEvict) pass 3/3. Noi dung PDB/eviction API 429/drain da dung.

validate.js: LỖI con lai o lessons-architecture.js (lesson-architecture-022 body < 2500 ky tu) la thay doi cua nhan vien khac / ton tai tai HEAD, khong thuoc file nhiem vu cua T4623R, khong sua theo luat chi sua file duoc huong. lessons-devops.js khong co loi validate.

test-lessons.js: lesson-devops-038 va lesson-devops-039 pass (RESULT 3/3), chay 3 lan xac dinh. check-owned: OK.
