# T3425R — Fact-check nội dung mới của T3425

Status: CANCELLED
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3425 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã review 2 lab mới trong `js/data/labs-gc.js` (lab-gc-058, lab-gc-059) so với HEAD:

- lab-gc-058: sửa tag GC log `Pause Full (Serial)` → `Pause Full (Allocation Failure)` (không phải tag thực của G1 JDK 17; Full GC do thiếu không gian evacuation/promotion ghi là Allocation Failure — Oracle JDK 17 GC Tuning). Sửa trong artifact (2 dòng GC(156)), hint, câu hỏi, đáp án ({{…}}), rubric.
- lab-gc-058: sửa cờ bịa `-XX:G1OldGenRegionSize=16m` → `-XX:G1HeapRegionSize=16m` (cờ này không tồn tại; G1 chỉ có G1HeapRegionSize áp dụng toàn heap, không riêng Old Gen), kèm điều chỉnh mô tả trong phần sửa dài hạn và rubric.
- lab-gc-059 (WeakHashMap cache giữ strong reference key): kiến thức đúng, giữ nguyên.
- Sinh lại `js/data/index-light.js` (`node scripts/build-light-index.js`) vì nhóm labs thay đổi.
- `node --check js/data/labs-gc.js` OK; `node scripts/validate.js` → OK — không có lỗi.

Status: DONE

- 2026-12-10T23:32 pipeline-doctor: huỷ review treo (task gốc đã commit / Verify-failed / không còn), vì nó chặn commit của các task khác cùng file.
