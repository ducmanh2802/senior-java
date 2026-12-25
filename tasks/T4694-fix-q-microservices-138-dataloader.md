# T4694 — Sửa microservices-138 (GraphQL BFF, DataLoader): cùng loại lỗi đã sửa ở api-043/api-074
Status: TODO
Agent: claude
Owns: `js/data/q-microservices.js`

## Mô tả
Reviewer của T4670 phát hiện microservices-138 mắc cùng loại lỗi DataLoader mà api-074 vừa được sửa (commit 8fb83910). Chỉ sửa microservices-138 (field `a`, và `follow` nếu cần); giữ nguyên id, q, level, tags. Cách viết đúng để đối chiếu: api-043, api-056, api-074 trong `js/data/q-api.js`. Không chép lại các câu đó: câu này là góc GraphQL BFF.

Lỗi cần sửa:
1. "DataLoader gom 100 lời gọi load(productId) trong cùng tick": sai với graphql-java. Thư viện này dispatch theo level (từng tầng field); chỉ chế độ exhausted dispatching (experimental, graphql-java 25+, phải tự bật) mới gần kiểu tick của JS.
2. `DataLoader.newMappedDataLoader(fn, id -> id)`: tham số thứ hai là `DataLoaderOptions`, không phải hàm lấy key, nên code không biên dịch.
3. `reg.registerDataLoader(...)`: không có hàm này; `DataLoaderRegistry` dùng `register(key, loader)`.
4. Bean nhận `DataLoaderRegistry` qua constructor (singleton): Spring for GraphQL tạo `DataLoaderRegistry` mới cho mỗi request; dùng chung một registry làm lẫn cache giữa các request. Cách đúng: `BatchLoaderRegistry.forName(...).registerMappedBatchLoader(...)` (hoặc `forTypePair`) kèm tham số `DataLoader<K, V>` trong `@SchemaMapping`, hoặc `@BatchMapping`.
5. Resolver dùng biến `dataLoaderRegistry` không được khai báo.
6. Coi APQ (Automatic Persisted Queries) là cách chặn query lạ: APQ chỉ cache hash → query, client vẫn gửi được query mới bất kỳ. Chặn query lạ cần allowlist / persisted query đăng ký trước (trusted documents).

## Nghiệm thu
- Code Java biên dịch được (stub hoặc jar thật Spring for GraphQL 1.3/2.x), có comment ở dòng quan trọng.
- Đủ **Tóm tắt:**, ### Ví dụ đời thực, ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip: ở cuối.
- `node scripts/check-owned.js tasks/T4694-fix-q-microservices-138-dataloader.md` → `check-owned: OK`.

## Notes
