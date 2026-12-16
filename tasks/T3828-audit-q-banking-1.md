# T3828 — Rà soát chất lượng 10 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: (free)
Owns: `js/data/q-banking.js`
Audit-ids: banking-011 banking-012 banking-013 banking-014 banking-015 banking-016 banking-017 banking-018 banking-019 banking-020

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 10 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-banking.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3828-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

Đã rà soát đủ 10 id bằng qtool show + đếm từ thật phần Trả lời mẫu, sửa bằng qtool apply (chỉ sửa chỗ sai/thiếu, số object trước/sau bằng nhau: banking vẫn 171 câu). Phần Trả lời mẫu sau sửa: 011=181, 012=214, 013=195, 014=169, 015=178, 016=179, 017=165, 018=198, 019=185, 020=192 từ — tất cả trong khoảng 150–220.

| id | lỗi | đã sửa |
|---|---|---|
| banking-011 | Số ngày 1/1 đến 31/1 ghi thành 31 ngày (theo hiệu số ngày là 30) và câu giải thích actual/365 mơ hồ về ngày đầu/cuối; cụm rác "(làm tròn tròn)"; typo "tài khoản lệ 1 đồng" | Sửa ví dụ thành 30 ngày theo hiệu số ngày (ghi chú một số sản phẩm quy định khác), đổi thành "(double rounding)", sửa "lệch 1 đồng" |
| banking-012 | ~~~seq khai báo actor Khach trùng hai lần; nhiều cụm vô nghĩa ("không thích lập trình", "hệ thống giữa giây mất điện", "Cảm ơn khách đã đồng bộ", "gọi điện bàn chuyển", "thông báo hết hạn mức"); hai nhãn seq lẫn dấu tiếng Việt giữa chuỗi không dấu; gợi ý lưu hàng đợi vào bộ nhớ đệm mâu thuẫn với yêu cầu độ bền khi mất điện | Bỏ actor trùng; sửa/xoá các cụm rác; chuẩn hoá nhãn seq về không dấu; chốt lưu yêu cầu vào cơ sở dữ liệu bền vững (không chỉ bộ nhớ đệm) và thông báo quá tải |
| banking-013 | Phần Trả lời mẫu chỉ 131 từ, dưới khoảng 150–220 | Bổ sung nội dung thực chất từ thân bài (capture cộng dồn không vượt số đã auth, job tự giải phóng hold hết hạn) thành 195 từ |
| banking-014 | Ví dụ TLV sai độ dài trường (26, 59, 62 khai độ dài không khớp giá trị); trường 54 ghi "250.00" trong khi luồng là 250.000 VND; typo "thanh phan" | Sửa độ dài từng trường cho khớp giá trị thật, số tiền thành 250000 (250.000 VND), sửa "thanh pho" |
| banking-015 | Phần Trả lời mẫu chỉ 130 từ; Ví dụ ghi ngày 5/2 "rơi vào thứ 6" (sai thực tế và không liên quan tới lỗi ngày 31); cột amount cho VND dùng NUMERIC(20,2) | Bỏ mốc thứ sai trong Ví dụ; đổi sang NUMERIC(20,0); bổ sung trần tiền trong mandate và kiểm tra trạng thái ACTIVE ngay trước khi ghi sổ (178 từ) |
| banking-016 | Lập luận "chỉ cần chặn bừa 1% là recall trông rất đẹp" sai cơ chế; đầu mục ngân sách 2000 ms nhưng các mục liệt kê cộng lại không tới 2000 ms mà không giải thích phần còn lại; Phần Trả lời mẫu 147 từ | Thay bằng accuracy paradox (đoán "không gian lận" cho mọi giao dịch cũng đúng trên 99%) và chi phí kỳ vọng; ghi rõ 2000 ms là ngân sách đầu-cuối gồm mạng và các bước ngoài decision; bổ sung grey release khi đổi ngưỡng/model (179 từ) |
| banking-017 | Ví dụ xử lý bằng "so sánh hash client ký" — hash trần ai cũng tính lại được nên không phải chữ ký/xác thực; Phần Trả lời mẫu lặp cụm "ký hash" gây hiểu sai ngược với bài | Mô tả đúng transaction signing: thiết bị ký chuỗi amount + beneficiary + txnId bằng khóa riêng trong Keystore/Secure Enclave, server verify bằng public key đã binding, và nêu rõ không phải hash trần; sửa câu tương ứng trong Trả lời mẫu (165 từ) |
| banking-018 | Bullet Partial break vô nghĩa/sai ("gốc mới phải về 0 nhưng lãi của phần rút bị tính cho cả kỳ"); Phần Trả lời mẫu chỉ 141 từ | Viết lại đúng bẫy: quên tách phần gốc rút ra để tính lại lãi không kỳ hạn cho số ngày thực gửi; bổ sung lưu phiên bản lãi suất theo effective_from/effective_to và thu hồi lãi đã trả bằng bút toán điều chỉnh (198 từ) |
| banking-019 | Không lỗi | Không sửa; đã kiểm lại số học bid/mid/ask, exponent ISO 4217 theo tiền đích, HALF_EVEN, thuật toán chia dư splitEvenly, revaluation và mẫu 185 từ — đều đúng |
| banking-020 | Cụm vô nghĩa ở đoạn throughput dry run: "nhưng không được gấp đôi" | Sửa thành yêu cầu giữ biên an toàn vì throughput thực tế thường giảm khi có khóa, index và bước đối soát kèm theo |

Nghiệm thu đã chạy: `node --check js/data/q-banking.js` OK; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` (các cảnh báo related-index/search-index cũ là có sẵn từ dữ liệu khác, không thuộc 10 id này); `node scripts/check-owned.js tasks/T3828-audit-q-banking-1.md` → `check-owned: OK`.
Reviewed-by: kilo (T3828R)
