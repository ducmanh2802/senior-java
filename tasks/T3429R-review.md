# T3429R — Fact-check nội dung mới của T3429

Status: DONE
Agent: opencode
Owns: `js/data/q-concurrency-jvm.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3429 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- **jvm-109**: sửa `-XX:G1HeapRegionSize=16m` → `2m`. Lý do: ergonomic mặc định với heap 4 GB là 2 MB (kiểm chứng `java -Xmx4g -XX:+PrintFlagsFinal` trên JDK 17 cho 2097152), 16 MB làm ngược mục tiêu pause thấp và mâu thuẫn câu ngay sau ("cần giảm region size"). Đã kiểm chứng là ĐÚNG, giữ nguyên: `-XX:+ZGenerational` trên JDK 21 (JEP 439), `-XX:ZCollectionInterval`/`ZAllocationSpikeTolerance` là flag ZGC thật (OpenJDK wiki + PrintFlagsFinal JDK 17), `-XX:ShenandoahGCHeuristics=adaptive` hợp lệ trên Linux JDK 17 (bản Windows không hỗ trợ Shenandoah nên không kiểm được local), dải region G1 1–32 MB trên JDK 17/21.
- **jvm-110**: (1) Sửa cách nói stack của thread: làm rõ 1 MB (Linux x86_64; 2 MB AArch64) là **reserved**, RSS/committed chỉ gồm page đã chạm tới — kiểm chứng bằng NMT thật trên JDK 17 (19 thread: stack reserved ≈19,5 MB nhưng committed ≈0,7 MB). Áp dụng ở bullet "Thread stack", bullet thread pool và câu trả lời mẫu. (2) Sửa danh sách category NMT: "Native Memory" → "Native Memory Tracking", bỏ "Unknown" (không xuất hiện trong summary JDK 17/21), thay bằng Logging/Arguments/Module — đối chiếu output `jcmd VM.native_memory summary` thật. Giữ nguyên các flag còn lại (`MaxDirectMemorySize`, `-Xss`, `UseContainerSupport` mặc định từ JDK 10) và con số overhead NMT 5–10% (có nguồn từ tài liệu Oracle về NMT detail).
- **jvm-111**: sửa lệnh runtime `JFR.start ... duration=0` — lệnh này bị JVM từ chối thật trên JDK 17 ("Could not start recording, duration must be at least 1 second", đã chạy thử). Thay bằng dạng đã chạy thử thành công: `JFR.start name=cont dumponexit=true filename=/tmp/cont.jfr maxage=1h maxsize=500m` (bỏ qua `duration` = không giới hạn; `filename` cần `dumponexit=true` hoặc duration hữu hạn). Đã kiểm chứng ĐÚNG, giữ nguyên: các tham số `StartFlightRecording` (disk/dumponexit/maxsize/maxage), `jdk.jfr.consumer.RecordingStream` (JDK 14+), tên event `jdk.ObjectAllocationInNewTLAB/OutsideTLAB`, `jdk.ExecutionSample`.
- Nghiệm thu: `node --check js/data/q-concurrency-jvm.js` OK; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo còn lại là có sẵn từ dữ liệu khác/index cũ, không thuộc file này). Đã chạy `node scripts/build-light-index.js` theo AGENTS mục 6 để đồng bộ `index-light.js` sau khi sửa câu hỏi. Không có lỗi markup hay chữ lạ trong 3 câu mới; không sửa văn phong/độ dài/bố cục.

