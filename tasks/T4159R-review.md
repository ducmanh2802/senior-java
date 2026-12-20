# T4159R — Fact-check nội dung mới của T4159

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4159 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- `lab-gc-074`: không có lỗi kỹ thuật. Đã kiểm: `MaxGCPauseMillis` là mục tiêu không phải giới hạn cứng; 13 young GC/1,44 s (~9/giây), mỗi 28–42 ms, GCT 1.083,8 s/3.600 s (~30,1%), FGC/FGCT=0; CPU GC ~2,4–3 core (8 worker × ~30–35% wall); heap 8g/live 5,8g; ZGC generational JDK 21 với `-XX:+ZGenerational` hợp lệ; không flag/API/metric bịa, số liệu khớp artifact.
- `lab-gc-075`: sửa 1 lỗi cơ chế + 1 thiếu cấu hình:
  - jstack trước ghi 11.200 WAITING nhưng summary/answer nói phần lớn "chờ socket read" trong khi chỉ 642 RUNNABLE (thread chờ socket read là RUNNABLE). Đổi sample `order-worker-0001` thành TIMED_WAITING trong `HttpClientImpl.send` (chờ response), `order-worker-1207` thành WAITING trong `ThreadPoolExecutor.getTask`; cập nhật summary/answer/rubric: 11.200 WAITING/TIMED_WAITING chủ yếu chờ response HttpClient, 642 RUNNABLE đọc/ghi socket, ít WAITING getTask.
  - Thêm `-XX:NativeMemoryTracking=summary` vào dòng JVM của scenario vì `jcmd VM.native_memory summary` chỉ có kết quả khi NMT bật lúc start; artifact NMT nếu không bật thì không hợp lệ.
- Kiểm tra: `node --check js/data/labs-gc.js` OK; `node scripts/check-owned.js tasks/T4159R-review.md` → `check-owned: OK`; `git diff HEAD --numstat -- js/data/labs-gc.js` → 345/0 (chỉ thêm, không sửa mục cũ); `bash scripts/verify-staged.sh HEAD` → OK.
- `node scripts/validate.js` hiện còn lỗi ngoài phạm vi task (working tree có edit chưa commit của agent khác): `q-java.js` syntax, `bugs.js`/`lessons-collections.js` related id không tồn tại, `index-light.js` stale, `path.js` tham chiếu câu hỏi thiếu. Không sửa các file này (không thuộc sở hữu). `js/data/labs-gc.js` không có lỗi validate; full validate chưa OK vì file khác đang được edit.
