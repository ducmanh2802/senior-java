# T4677R — Fact-check nội dung mới của T4677

Status: DONE
Agent: opencode
Owns: `js/data/labs-gc.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4677 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check `js/data/labs-gc.js` cho 2 lab mới (082, 083); không sửa nội dung ở HEAD, không thêm/xoá mục, không sửa file khác.

**lab-gc-082** (G1 humongous, region 4M, byte[] 3MB export Excel):
- Sửa số liệu không khớp: "~200.000 đơn hàng" + comment "// ghi 200.000 dòng" -> "~20.000 đơn hàng" (file .xlsx 3 MB không thể chứa 200k row).
- Sửa số heap: "~5 GB trống" -> "~3 GB trống" (log 8192M - 4980M = 3212M) ở scenario, question, answer, Dẫn chứng, rubric.
- Sửa comment code mẫu "ghi từng batch row, flush định kỳ" (XSSFWorkbook là in-memory, không batch) -> "ghi workbook trực tiếp ra response, không tạo byte[] trung gian".
- Kiểm tra đúng: ngưỡng humongous 50% region (4M -> 2M, 3MB humongous); log "Pause Young (Concurrent Start) (G1 Humongous Allocation)" đúng định dạng real (đã tái tạo trên JDK 17.0.12); tăng Xmx không sửa gốc; SXSSFWorkbook/streaming là hướng đúng.

**lab-gc-083** (Metaspace/classloader leak Groovy):
- Sửa "120 MB -> 480 MB" -> "485 MB" để khớp jcmd/question/answer.
- Thay artifact `jcmd-metaspace.txt` (format cũ không phải output thật của jcmd) bằng output thật: `jcmd VM.metaspace basic` (Both 485.00 MB used, MaxMetaspaceSize 512.00 MB) + `jcmd VM.classloader_stats` (Total 285000 class; GroovyClassLoader 180000 class, ChunkSz 325058560 ~ 310 MB; tổng ChunkSz 520058560 / BlockSz 510000000 khớp các dòng).
- Cập nhật Dẫn chứng + rubric sang tên command thật; "Dài hạn" và Senior tip dùng `jcmd VM.metaspace show-loaders` (subcommand thật, đã kiểm tra trên JDK 17.0.12).
- Kiểm tra đúng: class chỉ unload khi classloader không còn reference; Metaspace là native metadata, không phải heap; "Full GC (Metadata GC Threshold)" là reason GC thật; tăng MaxMetaspaceSize chỉ trì hoãn.

Kết quả: `node scripts/validate.js` -> OK — không có lỗi; `node scripts/check-owned.js tasks/T4677R-review.md` -> check-owned: OK. Không commit/không sửa file ngoài quyền sở hữu. (validate còn warning related-index/search-index đã cũ; related-index.js đang bị sửa trong working tree bởi việc khác và search-index.js không thuộc quyền sở hữu của task này, nên không rebuild để không ghi đè nội dung người khác.)
