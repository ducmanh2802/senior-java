# T3601 — 1 câu hỏi thật (Axon 2025): thiết kế code tận dụng tối đa máy 4 core

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`

Nguồn: bài kể 4 vòng phỏng vấn Backend tại **Axon** (Viblo, đăng 24/04/2025): ở vòng technical sâu, session coding nâng cao + system/OS, interviewer hỏi nguyên văn "Nếu hệ thống có 4 core, em thiết kế code sao để tận dụng tối đa?".
Topic **concurrency** (đọc hết; concurrency-003 sizing pool, concurrency-014 ForkJoin, concurrency-082 false sharing đã có — không lặp lại, chỉ tham chiếu). Thêm 1 câu, level senior:
1. Máy 4 core, một job tính toán nặng (ví dụ xử lý 10 triệu bản ghi / nén / hash): thiết kế để dùng hết 4 core. Phải nói: chia việc (partition dữ liệu độc lập, không chia sẻ trạng thái), số thread = số core cho CPU-bound, work-stealing/ForkJoin, tránh lock contention và false sharing, định luật Amdahl (phần tuần tự giới hạn speedup — tính ví dụ số), đo bằng JMH/profiler (speedup thực tế 4 core ≠ 4x: GC, cache, memory bandwidth), container CPU limit (availableProcessors trong K8s), khi nào I/O-bound thì khác. Có đoạn code ngắn ≤ 30 dòng.
   seen: `seen: [{ company: 'Axon', year: 2025, round: 'technical', url: 'https://viblo.asia/p/4-vong-phong-van-tai-axon-ap-luc-bat-ngo-va-nhung-bai-hoc-khong-sach-vo-nao-day-m2vJPzooVeK' }]`

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau (`grep -c "id: '"`), số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).
> Sơ đồ luồng nhiều bên (≥ 3 hệ thống): dùng khối `~~~seq` (cú pháp trong AGENTS.md mục 5).

## Quy tắc chung (bắt buộc)
- Đọc AGENTS.md mục 4, 5, 6 và 13 (`seen`). Người đọc: dev Java 4–8 năm chuẩn bị Senior/Lead, cần giải thích **từ gốc, rất chi tiết, có ví dụ đời thực**.
- **Chỉ THÊM** câu mới vào cuối mảng trong `js/data/q-concurrency-jvm.js`; id tiếp nối số lớn nhất hiện có của topic (kiểm tra trùng id trước khi ghi). Không sửa câu cũ.
- TRƯỚC khi viết, đọc hết câu cùng topic để **không trùng ý**. Level: khoảng 25% mid / 55% senior / 20% lead (với ít câu thì chọn sao cho sát nhất).
- Mỗi đáp án: `**Tóm tắt:**` → các mục ### (cơ chế VÌ SAO, ví dụ/số liệu, bảng trade-off, pitfall production) → `### Ví dụ đời thực` → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`. 3000–5000 ký tự. `follow` 2–3 câu.
- Mỗi câu có trường `seen` đúng như ghi bên dưới (URL đã được kiểm tra mở được). Không đổi tên công ty, không thêm nguồn khác, không đoán.
- Không backtick, không `${` trong template literal. Không chạy file .js trực tiếp, luôn dùng `node`. Đúng kỹ thuật Java 17/21, Spring Boot 3.x; không bịa API/flag; không chắc thì bỏ.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3601-q-seen-concurrency-4core.md` → `check-owned: OK`. KHÔNG commit. Ghi Status: DONE + danh sách id mới vào Notes.

## Notes

- Thêm id: concurrency-115 (level senior, topic concurrency; seen: Axon 2025, round technical).
Reviewed-by: kilo (T3601R)
