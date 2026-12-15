# T3827 — Rà soát chất lượng 10 câu hỏi trong q-concurrency-jvm.js (chủ đề jvm)

Status: DONE
Agent: (free)
Owns: `js/data/q-concurrency-jvm.js`
Audit-ids: jvm-024 jvm-025 jvm-026 jvm-027 jvm-028 jvm-029 jvm-030 jvm-031 jvm-076 jvm-077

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
`node --check js/data/q-concurrency-jvm.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3827-audit-q-jvm-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| jvm-024 | Heading là "Trả lời miệng 1 phút", thiếu heading chuẩn; phần trả lời mẫu chỉ 131 từ | Đổi thành "Trả lời mẫu khi phỏng vấn" và bổ sung câu chốt, đạt 182 từ |
| jvm-025 | Trùng nguyên văn mục "Trả lời miệng 1 phút" và "Trả lời mẫu khi phỏng vấn"; mẫu chỉ 128 từ | Xoá bản trùng, giữ một mục "Trả lời mẫu khi phỏng vấn" và bổ sung, đạt 172 từ |
| jvm-026 | không lỗi | Không sửa (đã đối chiếu thông điệp OOM, cơ chế fetch/streaming và số liệu cấp phát) |
| jvm-027 | Tóm tắt ghi "4 pha" mâu thuẫn với Pha 0–4; mục trả lời mẫu nêu vùng Internal cho direct buffer trong khi từ JDK 11+ direct buffer nằm ở vùng Other | Sửa tóm tắt thành pha chuẩn bị cộng 4 pha xử lý; đổi Internal thành Other kèm ghi chú từ JDK 11+ |
| jvm-028 | Hai heading ví dụ trùng ý; committed heap 3,2 GB vượt -Xmx3g | Đổi heading đầu thành "Tình huống hay gặp"; sửa committed thành khoảng 2,9 GB và câu trả lời mẫu thành gần 3 GB |
| jvm-029 | không lỗi | Không sửa (đã đối chiếu OmitStackTraceInFastThrow, chi phí fillInStackTrace và constructor writableStackTrace) |
| jvm-030 | không lỗi | Không sửa (đã đối chiếu JMH, Blackhole, fork/warm-up và cách đọc sai số) |
| jvm-031 | không lỗi | Không sửa (đã đối chiếu premain/ClassFileTransformer, JEP 451 và quy trình đưa agent lên production) |
| jvm-076 | Các đoạn Ví dụ đời thực, Trả lời mẫu và Senior tip bị thụt 2 dấu cách; direct memory 1,2 GB trong ví dụ vượt giới hạn mặc định khi heap 512 MB | Bỏ thụt lề ở đầu đoạn và dòng Senior tip; sửa ví dụ thành direct memory lên gần 480 MB (mẫu 168 từ, giữ nguyên) |
| jvm-077 | Mục trả lời mẫu 146 từ; log mẫu không khớp số học giữa region và heap; mốc "Evacuation Failure" ghi từ JDK 21 chưa đúng | Bổ sung mẫu đạt 180 từ; sửa log thành Old regions 800->816 và heap 5040M->3810M, đổi heading thành đoạn log G1; sửa mốc từ JDK 18 với dạng ghi trong dòng Pause |
Reviewed-by: kilo (T3827R)
