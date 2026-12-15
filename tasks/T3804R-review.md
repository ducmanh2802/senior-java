# T3804R — Fact-check nội dung mới của T3804

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3804 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- core-129: sửa khẳng định sai cơ chế: (1) quên unlink/addToTail khi put trùng key không gây "memory leak" — chỉ sai thứ tự LRU; (2) ConcurrentModificationException chỉ xảy ra khi iterate đồng thời sửa, không phải hệ quả trực tiếp của hai luồng cùng get; (3) bỏ khẳng định "Caffeine/Guava dùng striped lock" — Guava segmented đúng, Caffeine dùng ConcurrentHashMap + bộ đệm khác cơ chế.
- core-130: sửa dấu "..evaluate" thừa và ghi rõ VariableExpr phải thêm vào danh sách permits của sealed interface.
- core-131: (1) TreeMap không "thread-safe cho read (single-thread write)" — đọc/ghi đồng thời không đồng bộ là không an toàn, sửa theo hướng ConcurrentSkipListMap/lock; (2) hàm hash trong code là Murmur3 fmix64 trên String.hashCode() 32-bit, không phải splitmix64 (sửa cả comment, pitfall và câu trả lời mẫu, kèm lưu ý entropy vẫn giới hạn 32-bit); (3) bỏ gợi ý "hash(key + random_salt)" — salt ngẫu nhiên mỗi lần tra phá vỡ mapping xác định, thay bằng tiền-hash xác định.
- core-132: (1) HashMap+DLL không phải O(1) "deterministic" — là expected/trung bình; (2) sửa khuyến nghị sai nguy hiểm: không dùng read lock của ReentrantReadWriteLock cho get vì get của LRU tự nó là thao tác ghi (di chuyển node) — phải dùng lock độc quyền/striped bao cả get lẫn put (sửa ở bảng, mục mở rộng, ví dụ đời thực, câu trả lời mẫu và Senior tip); (3) ConcurrentHashMap một mình không duy trì thứ tự/eviction của LRU.
- core-133: (1) sửa mâu thuẫn unary minus vs lũy thừa: với code đã cho, `-3^2 = (-3)^2 = 9` chứ không phải -9 — sửa ở demo, test biên, câu trả lời mẫu và Senior tip, kèm lưu ý convention Python (-9) cần grammar đặt unary ở trên factor; (2) Senior tip gọi recursive descent là "bottom-up" và shunting-yard là "top-down" đều sai thuật ngữ — recursive descent là top-down, shunting-yard là iterative dùng stack; (3) bỏ khẳng định "1000 token nested an toàn với -Xss mặc định" (mâu thuẫn chính pitfall trong câu, có thể StackOverflowError); (4) ghi rõ thân hàm tokenizer bị lược bỏ trong snippet.
- core-134: (1) sửa `TreeMap<Long, String>>` thừa một dấu `>`; (2) bổ sung import ConcurrentHashMap còn thiếu trong snippet; (3) sửa `measureRedistributionRatioOnAdd` luôn trả 0 (snapshot "before" được lấy sau khi đã addNode) thành snapshot trước khi add; (4) sửa `estimateRemoveRatio` lệch một: bỏ 1 node khỏi N node thì tỉ lệ ≈ 1/N (trước khi bỏ), không phải 1/(N-1) — sửa cả ví dụ 1/19→1/20; (5) sửa công thức weighted: thêm node weight=2 vào 20 node weight=1 thì ≈9.1% (2/22), không phải 1/21≈4.8% (sửa mục weighted và ví dụ đời thực); (6) bảng Jump Consistent Hash: chỉ thêm bucket cuối mới O(1), bỏ bucket ở giữa không hỗ trợ trực tiếp.
- Kiểm chứng: trích các snippet Java của core-130/131/134, biên dịch bằng JDK với `-encoding UTF-8` và chạy thử — đều chạy, đầu ra khớp kỳ vọng đã sửa (parser đúng các case; consistent hashing phân bố/redistribution sát lý thuyết).
- Nghiệm thu: `node scripts/check-owned.js tasks/T3804R-review.md` → `check-owned: OK`. `node scripts/validate.js` toàn cục vẫn báo 1 lỗi duy nhất ở `q-security.js: security-145` (file không thuộc quyền sở hữu của task này, nội dung mới của task khác trong cùng worktree) và các cảnh báo index cũ do dữ liệu của task khác — không có lỗi nào thuộc `js/data/q-java.js`.
