# T4752 — Rà soát chất lượng 3 câu hỏi trong q-banking.js (chủ đề banking)

Status: DONE
Agent: claude
Reviewed-by: claude (tự rà soát, Claude làm trực tiếp)
Owns: `js/data/q-banking.js`
Audit-ids: banking-178 banking-179 banking-180

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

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
`node --check js/data/q-banking.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4752-audit-q-banking-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| banking-178 | code reverse() chỉ đảo một chân của bút toán (làm tổng nợ khác tổng có); quy ước dấu trong balance() không ghi rõ (ngược với ví dụ tài khoản 1111); khẳng định "số dư không được lưu sẵn" và senior tip dùng cache có TTL cho số dư (sai với core banking: bảng balance cập nhật trong cùng transaction với entry) | reverse() đảo mọi chân; thêm comment quy ước dư Nợ/dư Có; ví dụ nhắc đảo cả chân đối ứng; thêm lỗi hay gặp; Tóm tắt, Trả lời mẫu, Senior tip sửa thành bảng balance cập nhật cùng transaction + job đối chiếu |
| banking-179 | "khoản nợ nguyên chất" (sai thuật ngữ, đúng là vị thế ròng/net position) ở 4 chỗ; ví dụ bỏ qua bù trừ (phải có đủ 50 tỷ gộp); bảng trade-off ghi T+1 là "thanh toán trong ngày", T+2 cho "chuyển tiền quốc tế"; typo "công tiền", "gọi ngay", "thành thừa/thành nợ"; không phân biệt chuyển nhanh 24/7 với giao dịch theo lô | đổi sang vị thế ròng; ví dụ chuyển đi 120 tỷ, nhận 70 tỷ, ròng âm 50 tỷ; T+1: bù trừ thẻ, chuyển khoản theo lô; T+2: chứng khoán, spot FX; sửa typo; thêm ghi chú NAPAS 247 ghi có tức thì, quyết toán ròng theo phiên |
| banking-180 | khóa khớp gồm cả số tiền (mâu thuẫn với phát hiện AMOUNT_MISMATCH và với code dùng txnId+currency); "chia lô theo ngày" với file một ngày thì không song song được; index trên amount | khóa = txnId + loại tiền, số tiền so sánh sau khi khớp (giải thích vì sao); chia lô theo hash(txnId) mod 64; index (transaction_id, currency); comment code minh hoạ một lô; sửa "phân loại nghìn" |
