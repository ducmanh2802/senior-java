# T3722 — Rà soát chất lượng 10 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: (free)
Owns: `js/data/q-java.js`
Audit-ids: core-081 core-082 core-083 core-084 core-085 core-086 core-087 core-088 core-089 core-090

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3722-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-081 | Code mẫu mâu thuẫn Tóm tắt/bảng/ví dụ đời thực: khối gọi dịch vụ giá lỗi là ném ngay, không retry/fallback | Sửa khối catch: retry đúng 1 lần rồi log warn và dùng giá mặc định, không fail toàn bộ yêu cầu |
| core-082 | không lỗi | không sửa |
| core-083 | Tóm tắt nói compact strings chọn Latin-1 "cho chuỗi chỉ ASCII" — tiêu chí thật là toàn bộ ký tự thuộc Latin-1 | Sửa thành "cho chuỗi toàn ký tự Latin-1" |
| core-084 | Nói tuyệt đối 4xx không retry, thiếu ngoại lệ 408/429 | Bổ sung ngoại lệ 408/429 có thể retry sau backoff ở Tóm tắt và mục Cơ chế hoạt động |
| core-085 | Comment ví dụ copy ghi "src extends Number, dest super Integer" — một câu dùng hai T khác nhau | Sửa comment: T=Integer, {{List<Integer>}} khớp {{? extends Integer}}, {{List<Number>}} khớp {{? super Integer}} |
| core-086 | (1) Nói substring/replace luôn trả String mới; (2) nói StringTable giữ strong reference với intern(); (3) nói KeyStore giữ khóa trong vùng nhớ được bảo vệ | Sửa: thường trả mới trừ trường hợp không đổi (substring toàn phần trả lại chính chuỗi); StringTable (Java 7+) chỉ giữ tham chiếu yếu — đã kiểm chứng trên JDK 17 — secret không intern vì thành bản dùng chung trong pool; ghi rõ PKCS#11/HSM; sửa câu follow tương ứng |
| core-087 | không lỗi | không sửa |
| core-088 | Viết "Consumer<Object> truyền được vào chỗ cần Consumer<String>" — sai vì generic invariant | Sửa thành {{Consumer<? super String>}} |
| core-089 | (1) Nói intern chuỗi động gây rò rỉ vì StringTable giữ strong reference; (2) nói mặc định 65536 buckets cố định gây va chạm — từ JDK 11 bảng tự resize, -XX:StringTableSize chỉ là kích thước khởi tạo | Sửa cơ chế: bảng chỉ giữ tham chiếu yếu, tác hại thật là phình bảng/va chạm/GC tốn công quét dọn mục hết tham chiếu; ghi rõ tự resize từ JDK 11; sửa câu follow; đoạn trả lời mẫu vẫn 209 từ (đếm thật) |
| core-090 | không lỗi | không sửa |

Kiểm tra chung cả 10 id: đủ **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn,
> Senior tip: và follow; không trùng heading, không backtick/`${`/chữ Trung-Nhật-Hàn, không `+- `;
mọi khối ~~~ đóng đủ, không có ~~~seq/~~~flow trong 10 câu này nên không phát sinh lỗi actor;
đếm thật đoạn trả lời mẫu: core-081 156, core-082 154, core-083 179, core-084 205, core-085 200,
core-086 196, core-087 209, core-088 204, core-089 209, core-090 207 từ — đều trong khoảng 150–220.
Số object không đổi (3469 câu hỏi như trước khi sửa).

Reviewed-by: kilo (T3722R)
