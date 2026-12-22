# T4270 — Rà soát chất lượng 10 câu hỏi trong q-english.js (chủ đề english)

Status: DONE
Agent: (free)
Owns: `js/data/q-english.js`
Audit-ids: english-021 english-022 english-023 english-024 english-025 english-026 english-027 english-028 english-029 english-030

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-english.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-english.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4270-audit-q-english-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Audit 10 id `english-021`..`english-030` (mỗi id một lần). Sau khi sửa, mọi câu đều có **Tóm tắt:**, `### Trả lời mẫu khi phỏng vấn` 154–185 từ, `### Ví dụ đời thực`, `> Senior tip:` và `follow` 3 ý; không heading trùng, không khối rác `Full sample answer`, không CJK/ký tự lạ, không dòng `+-`; object trước/sau bằng nhau.

| id | lỗi | đã sửa |
|---|---|---|
| english-021 | Thiếu `### Trả lời mẫu khi phỏng vấn` và `### Ví dụ đời thực`; khối `Full sample answer` chỉ là hướng dẫn rác | Thêm câu trả lời mẫu 185 từ; thay khối rác bằng Ví dụ (120M redirect, p95 180ms→35ms); thêm dòng trống |
| english-022 | Thiếu heading trả lời mẫu và Ví dụ; khối rác `Full sample answer` | Thêm 165 từ; thay rác bằng Ví dụ (crash 4 phút, replay 50 message, idempotent skip); thêm dòng trống |
| english-023 | Thiếu heading trả lời mẫu và Ví dụ; khối rác `Full sample answer` | Thêm 154 từ; thay rác bằng Ví dụ (2 transfer 60, balance 100→-20, conditional update); thêm dòng trống |
| english-024 | Thiếu heading trả lời mẫu và Ví dụ; khối rác `Full sample answer` | Thêm 169 từ; thay rác bằng Ví dụ (0.1% trùng, 2 consumer group, Helm fix); thêm dòng trống |
| english-025 | Heading `Sample answer` chỉ 87 từ (<150), thiếu `### Trả lời mẫu...` và `### Ví dụ đời thực` | Đổi heading, mở rộng câu trả lời lên 158 từ; thêm Ví dụ (blocker 2 ngày, DLQ 3 giờ); thêm dòng trống |
| english-026 | Heading `Sample answer` 177 từ (đã trong range) nhưng ghi sai `đườngritical`; thiếu `### Trả lời mẫu...` và `### Ví dụ đời thực` | Đổi heading; sửa typo thành `đường đi quyết định`; thêm Ví dụ (delay 1 tuần, staging→release); thêm dòng trống |
| english-027 | Thiếu heading trả lời mẫu và Ví dụ; khối rác `Full sample answer` | Thêm 159 từ; thay rác bằng Ví dụ (review 800 dòng, rename 2-line diff); thêm dòng trống |
| english-028 | Heading `Sample answer` 144 từ (<150), thiếu `### Trả lời mẫu...` và `### Ví dụ đời thực` | Đổi heading, mở rộng câu trả lời lên 170 từ; thêm Ví dụ (không biết eBPF, 3 bước, cam kết data); thêm dòng trống |
| english-029 | Thiếu heading trả lời mẫu và Ví dụ; khối rác `Full sample answer` | Thêm 166 từ; thay rác bằng Ví dụ (p99 900ms, Full GC/40 phút → 1/ngày, p99 120ms); thêm dòng trống |
| english-030 | Thiếu heading trả lời mẫu và Ví dụ; khối rác `Full sample answer` | Thêm 159 từ; thay rác bằng Ví dụ (cycle time 3.2→1.8 ngày, review wait 1.6→0.4); thêm dòng trống |

Kiểm chéo kỹ thuật: Kafka 3.0 mặc định `enable.idempotence=true`/`acks=all`/`session.timeout.ms=45s` đúng; ZGC/Shenandoah production-ready từ Java 15 đúng. Chạy: `node --check` OK, `node scripts/build-light-index.js`, `node scripts/validate.js` → `OK — không có lỗi.`, `node scripts/check-owned.js tasks/T4270-audit-q-english-1.md` → `check-owned: OK`. Không commit.
Reviewed-by: kilo (T4270R)
