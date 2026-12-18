# T4060 — Rà soát chất lượng 3 câu hỏi trong q-microservices.js (chủ đề microservices)

Status: DONE
Agent: (free)
Owns: `js/data/q-microservices.js`
Audit-ids: microservices-173 microservices-174 microservices-175

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-microservices.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-microservices.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4060-audit-q-microservices-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| microservices-173 | Heading `### Vi du ma Java` và 2 dòng mô tả thiếu dấu tiếng Việt; comment code mâu thuẫn với code (nói "gọi song song" nhưng code gọi tuần tự) | Heading, comment và 2 dòng mô tả viết có dấu; comment nói production nên gọi song song, code minh hoạ giữ nguyên để dễ đọc |
| microservices-174 | Giải thích mTLS sai cơ chế: app Java không cần tự cấu hình TLS khi sidecar xử lý; "service không gửi certificate" không đúng vì sidecar mới là bên chứng minh danh tính | Sửa 2 chỗ: sidecar không có/không nhận được chứng chỉ workload thì bị từ chối; nêu app thường HTTP nội bộ và chỉ gặp SSLHandshakeException nếu app tự bật TLS mà không tin CA Istio |
| microservices-175 | Không lỗi | Giữ nguyên |

Lưu ý kiểm tra: `node --check js/data/q-microservices.js` → OK; `node scripts/qtool.js check ... 3 id` → OK; `node scripts/build-light-index.js` → OK (đã ghi `js/data/index-light.js`); `node scripts/check-owned.js tasks/T4060-audit-q-microservices-1.md` → `check-owned: OK`. `node scripts/validate.js` còn đúng 1 lỗi ngoài phạm vi task: `js/data/labs-thread-test.js` (file untracked/tạm của agent khác, chưa khai báo trong `js/core/data-manifest.js`) — không phải file của task này; cảnh báo `path.js`/`related-index.js`/`search-index.js` do dữ liệu đang được agent khác sửa đồng thời. Không có dòng lỗi nào trỏ tới `q-microservices.js` hay `microservices-173/174/175`.
Reviewed-by: kilo (T4060R)
