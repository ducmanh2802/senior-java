# T4670 — Sửa api-074 (GraphQL N+1, DataLoader): cùng các lỗi đã sửa ở api-043

Status: TODO
Agent: claude
Owns: `js/data/q-api.js`

## Bối cảnh
Reviewer của T4666 (commit 516a1512) đã sửa api-043. Họ thấy api-074 gần trùng api-043 bản cũ và còn nguyên các lỗi đã sửa ở đó. Chỉ id **api-074**. Lấy api-043 bản hiện tại làm chuẩn để đối chiếu (đọc bằng qtool, không chép nguyên văn).

1. **Annotation bịa:** Spring for GraphQL không có `@DataLoader` (ở code dòng khoảng 16 và ở Senior tip). Dùng API thật: `BatchLoaderRegistry` (`forTypePair(...).registerMappedBatchLoader`/`registerBatchLoader`), tham số `DataLoader` trong `@SchemaMapping`, hoặc `@BatchMapping`.
2. **Cơ chế batching sai:** "gom key trong cùng tick event-loop / microtask" là mô hình của DataLoader bên JavaScript. graphql-java dispatch DataLoader theo từng level của query (ở Tóm tắt, mục Batching, Trả lời mẫu).
3. **Bảng "khi nào DataLoader không đủ":**
   - "nested list ... key không phẳng": DataLoader vẫn batch được ở mỗi level. Cái khó thật là phân trang hoặc giới hạn theo từng cha (ROW_NUMBER/LATERAL).
   - Authorization: kiểm quyền ở resolver (`@PreAuthorize`), không dùng `@defer` cho field nhạy cảm.
   - Argument động: sửa cho đúng cách batch theo (key, args).
4. **@defer/@stream:**
   - Đây là RFC (incremental delivery), chưa vào GraphQL spec chính thức. graphql-java hỗ trợ dạng experimental (kiểm phiên bản).
   - Cú pháp: `@defer` đặt trên fragment (inline fragment hoặc fragment spread), không đặt trên field.
   - Câu "Spring GraphQL 1.2+ hỗ trợ @defer qua DeferredResult/Flux": chỉ giữ nếu kiểm chứng được bằng tài liệu chính thức, nếu không thì bỏ.
5. **Số liệu và từ:**
   - 10 users → 10 accounts → 100 transactions → 100 merchants. Mỗi item cha một query: 1 + 10 + 10 + 100 = 121 query, không phải 221. Kiểm lại cách đếm và sửa cho nhất quán ở Ví dụ và Trả lời mẫu.
   - Batch endpoint REST không gọi là gRPC.
6. Trả lời mẫu 150–220 từ, khớp phần đã sửa.

## Việc cần làm
1. Đọc `node scripts/qtool.js show js/data/q-api.js api-074 api-043`. KHÔNG đọc cả file.
2. Kiểm API bằng javadoc hoặc mã nguồn của spring-graphql 1.3+/2.x và graphql-java 22+: tải jar từ Maven Central vào thư mục tạm, dùng javap.
3. Sửa đúng các điểm trên. Không xoá mục, không đổi id/q. Chú ý: trường `a` của nhiều id trong q-api.js là chuỗi JSON nháy kép, nên dùng `@@ fix <id> raw` của qtool (xem notes T4645/T4666).

## Luật
- Chỉ sửa `js/data/q-api.js`, chỉ api-074, ghi bằng `node scripts/qtool.js apply`. Số object trước và sau phải bằng nhau.
- Không backtick, không `${`; tiếng Việt có dấu.
- KHÔNG git commit/push/stash/checkout/restore/reset/clean.

## Nghiệm thu
`node --check js/data/q-api.js`; `node scripts/qtool.js check js/data/q-api.js api-074`; `node scripts/validate.js` → `OK — không có lỗi.` (lỗi ở file người khác thì ghi lại); `node scripts/check-owned.js tasks/T4670-fix-q-api-074-graphql-dataloader.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `điểm | lỗi | đã sửa | nguồn kiểm chứng`.

## Notes
