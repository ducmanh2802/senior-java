# T4701 — Tách cụm câu DynamoDB hot partition trùng nhau (2/3): aws-085, aws-094, aws-103
Status: DONE

## Notes
- aws-085 → hot key đọc (DAX, Caffeine TTL, read sharding); aws-094 → scatter-gather shard; aws-103 → shard động theo tenant.
- check-owned: OK (js/data/q-aws.js). validate: lỗi lessons-osnet.js (pre-existing, không sở hữu) và index-light.js cũ không thể build do lỗi lessons-osnet.js.
Agent: kilo
Owns: `js/data/q-aws.js`
After: T4700

## Bối cảnh
Xem phần Bối cảnh của `tasks/T4700-fix-q-aws-dynamodb-overlap-1.md`: danh sách câu "gốc" không sửa, các câu DynamoDB khác không được lặp, quy tắc giữ id/level. Đọc cả 3 câu T4700 đã viết lại (aws-051, 064, 091) để không trùng.

## Việc cần làm (task này)
1. **aws-085** → **hot key khi ĐỌC** (không phải ghi): một item/partition bị đọc rất nhiều (cấu hình merchant, tỷ giá, sản phẩm hot). Nội dung: trần ~3.000 RCU mỗi partition; eventually consistent và strongly consistent read tốn RCU khác nhau; DAX (item cache, query cache, write-through; strongly consistent read đi thẳng xuống DynamoDB nên DAX không giúp); cache trong ứng dụng (Caffeine) có TTL; nhân bản item nóng ra N bản (read sharding). Không lặp aws-137 (cache cho RDS).
2. **aws-094** → **đọc trên bảng đã shard**: scatter-gather N shard song song (SDK async hoặc virtual threads); gộp kết quả có thứ tự (k-way merge theo sort key); phân trang khi đọc nhiều shard (LastEvaluatedKey của từng shard, gộp thành một token); chi phí RCU và latency p99 tăng theo số shard; chọn số shard cân bằng giữa ghi và đọc.
3. **aws-103** → **số shard động theo tenant**: merchant nhỏ 1 shard, merchant lớn N shard theo cấu hình (bảng shard-map có version); calculated suffix (hash(transactionId) % N) để GetItem trực tiếp, không cần scatter; đổi N khi merchant lớn lên (trong giai đoạn chuyển phải đọc cả map cũ và mới); khi nào tách merchant cực lớn sang bảng riêng. Không lặp aws-161 (suffix cố định) và aws-167 (migration).

Mỗi câu:
- q theo phong cách phỏng vấn thật, có tình huống và số liệu **khác** các câu khác.
- Đáp án theo chuẩn mục 6 AGENTS.md, 3000–6000 ký tự.
- Code ≤ 30 dòng, chỉ dùng API thật của AWS SDK for Java 2.x. Muốn kiểm API thì tải jar về D:/tmp-claude/T4701/ rồi dùng javap.

## Nghiệm thu
- So với `git show HEAD:js/data/q-aws.js`: chỉ 3 id trên thay đổi, số object không đổi.
- `node scripts/check-owned.js tasks/T4701-fix-q-aws-dynamodb-overlap-2.md` → `check-owned: OK`; `node scripts/validate.js` không có lỗi mới.
- Notes: bảng id | góc cũ | góc mới | nguồn đã kiểm.

## Notes
Reviewed-by: kilo (T4701R)
