# T3386R — Fact-check nội dung mới của T3386

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3386 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã sửa 3 lỗi kỹ thuật trong 3 lab mới (lab-gc-055, 056, 057):

**lab-gc-056 (Parallel GC 24GB):**
- Sửa sai lầm cốt lõi: Ghi nhận Full GC Parallel là **STW** — app thread dừng, chỉ GC thread chạy → 8 thread trên limit 16 core KHÔNG bị CFS throttle. Pause 6.2s do bản chất compact 15 GB live data, không do throttle.
- Sửa artifact `cpu-throttle-metrics.txt`: Throttle metric (11-14s/30s) xuất hiện **giữa các đợt GC** do app thread allocation rate cao, lúc Full GC STW thì throttle = 0.
- Sửa giải thích User/Real ratio: 48.2s/6.21s = 7.76x ≈ 8x lý tưởng → chứng minh GC thread **không bị throttle**.
- Sửa câu hỏi, hints, answer, rubric cho phù hợp cơ chế đúng.

**lab-gc-057 (JSON logging):**
- Sửa title: "2 GB/s" → "~80 MB/s" (khớp với dữ liệu JFR: 2000 req/s × 4 dòng × ~10 KB = 80 MB/s).
- Sửa thuật ngữ "Allocation rate": ~10 KB/dòng (không phải 2-3 KB), 80 MB/s tổng (không phải 12 MB/s).

**lab-gc-055 (String.intern):**
- Không có lỗi kỹ thuật, chỉ có chữ "잠시" (Hàn) lẫn vào answer của lab-gc-056 → đã sửa thành "tạm".

Chạy `node scripts/build-light-index.js` và `node scripts/validate.js` → OK.
