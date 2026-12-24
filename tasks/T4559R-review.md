# T4559R — Fact-check nội dung mới của T4559

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4559 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check nội dung mới lab-gc-078..081; chỉ sửa lỗi số liệu/khớp artifact, không thêm/xoá mục, không đụng nội dung đã có ở HEAD.

- **lab-gc-078:** sửa `old gen ~16 GB` -> `~20 GB` để khớp heap trước 22 GB / sau 18 GB (old 20 GB, reclaim ~4 GB). Các số 4.2s, 2-3 phút, 22->18 GB giữ nguyên và nhất quán.
- **lab-gc-079:** sửa `Young gen 1.3 GB` -> `~0.4 GB` vì log GC cho heap trước GC 1200M (không thể có young 1.3 GB); 0.4 GB / 1.2 GB/s ~= 300ms khớp chu kỳ Pause Young. Không đổi số allocation/JFR.
- **lab-gc-080:** sửa jstat cho khớp GC(187)/GC(214): FGC 186->188, FGCT 780.10->788.50 (+8.4s), O 100.00->39.50 (old ~20 GB: 20.4 GB trước / 7.9 GB sau), GCT = YGCT+FGCT (904.60 / 913.20). Sửa câu trích jstat trong answer; đổi các câu "chỉ G1" thành "mục tiêu của G1, Parallel bỏ qua" (tránh nói sai với Shenandoah); sửa câu "mỗi lần đỉnh đơn hàng Full GC kích hoạt" thành đỉnh tải -> allocation/promotion -> old gen đầy -> Full GC.
- **lab-gc-081:** sửa `20-50 KB` -> `1-2 MB` và `2-3 KB` -> `2-3 MB` để khớp 1.5 GB/s / 600 req/s (~2.5 MB/request, 70% từ log.debug); `Young gen 1.2 GB` -> `~0.45 GB` (0.45 GB / 1.5 GB/s ~= 300ms, khớp log ~1.2 GB trước / 830 MB sau). Bỏ "chỉ cho log" để không mâu thuẫn với 70%; sửa ngoặc thừa trong inline code, `içinde` -> `bên trong`, pattern CI check thiếu ngoặc.

Kết quả: `node scripts/validate.js` -> `OK — không có lỗi.` (exit 0; warning path/assess/index có sẵn, không lỗi). `node scripts/check-owned.js tasks/T4559R-review.md` -> `check-owned: OK (js/data/labs-gc.js)`.
