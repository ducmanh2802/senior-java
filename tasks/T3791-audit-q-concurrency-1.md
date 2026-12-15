# T3791 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề concurrency)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: concurrency-112 concurrency-113 concurrency-114 concurrency-115 jvm-001 jvm-002 jvm-003 jvm-004 jvm-005 jvm-006

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-concurrency-jvm.js <id>...`. KHÔNG đọc cả file.
2. Với MỖI câu kiểm tra:
   - Đúng kỹ thuật Java 17/21, Spring Boot 3.x/4.x, Hibernate 6/7, PostgreSQL 15+, Kafka 3.x, AWS hiện hành: không bịa API/flag/giá trị mặc định, đúng cơ chế, số liệu hợp lý, không nói đã lỗi thời.
   - Markup đúng AGENTS.md mục 5 (không backtick, không `${`, ~~~ khối đóng mở đủ, ~~~seq/~~~flow đúng cú pháp).
   - Không lẫn chữ Trung/Nhật/Hàn hay từ nước ngoài lạc vào.
   - Đủ các phần theo mục 6: **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn, > Senior tip:, follow.
   - Mỗi id phải có `### Trả lời mẫu khi phỏng vấn` dài **150–220 từ** (đếm thật); thiếu hoặc dưới 100 từ thì **thêm/viết lại** (giọng nói tự nhiên của ứng viên Senior).
   - Không có mục trùng lặp (ví dụ hai heading "Cơ chế" / hai "### Ví dụ đời thực"): gộp lại; không còn từ rác/chữ vô nghĩa, không còn dấu đầu dòng hỏng kiểu `+- ` (đổi thành `- `).
   - Mọi ~~~seq phải khai báo đủ actor ở dòng `actors:` (mọi tên xuất hiện trong mũi tên đều phải có trong danh sách).
3. **Chỉ sửa chỗ SAI/THIẾU.** Không viết lại cho hay hơn, không kéo dài cho đủ chữ, không xoá mục, không đổi id. Không chắc thì viết ở mức nguyên lý, bỏ chi tiết bịa. Số object trước/sau phải bằng nhau.

## Luật
- Đọc AGENTS.md (mục 4–6). Chỉ sửa file Owns, và chỉ các id trong Audit-ids (qtool `apply` với `@@ fix` an toàn nhất).
- Ngoại lệ cho luật "chỉ thêm": task rà soát được sửa nội dung có sẵn.
- Không commit.

## Nghiệm thu
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3791-audit-q-concurrency-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| concurrency-112 | Trả lời mẫu 140 từ (<150) | Đã bổ sung về AtomicInteger/ReentrantLock, đạt 200 từ |
| concurrency-113 | Trả lời mẫu 119 từ (<150) | Đã bổ sung về allOf/anyOf và join trong callback, đạt 172 từ |
| concurrency-114 | Trả lời mẫu 122 từ (<150) | Đã bổ sung về interrupt cờ và RejectedExecutionException, đạt 167 từ |
| concurrency-115 | không lỗi | không lỗi (172 từ) |
| jvm-001 | Trả lời mẫu 93 từ (<150) | Đã bổ sung về đọc thông điệp OOM, heap dump, Metaspace/native, đạt 196 từ |
| jvm-002 | Trả lời mẫu 91 từ (<150) | Đã bổ sung về đo 24h, ZGC CPU, CMS/Java 14, Serial, đạt 207 từ |
| jvm-003 | Trả lời mẫu 102 từ (<150) | Đã bổ sung về MaxRAMPercentage mặc định 25%, bậc 5%, trần native, đạt 177 từ |
| jvm-004 | Trả lời mẫu 109 từ (<150) | Đã bổ sung về HeapDumpPath, bắt OOME, ExitOnOutOfMemoryError, đạt 167 từ |
| jvm-005 | Trả lời mẫu 125 từ (<150) | Đã bổ sung dấu hiệu leak old gen sau GC và không restart định kỳ, đạt 191 từ |
| jvm-006 | Trả lời mẫu 125 từ (<150); lệnh `asprof` sai | Đã bổ sung về native frame/async-profiler/JFR, đạt 185 từ; đổi `asprof` → `profiler.sh` |
Reviewed-by: kilo (T3791R)
