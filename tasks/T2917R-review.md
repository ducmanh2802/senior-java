# T2917R — Fact-check nội dung mới của T2917

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2917 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Đã review đầy đủ 2 bài học mới: lesson-collections-017 (TreeMap time-index: floorEntry, headMap/tailMap/subMap, eviction) và lesson-collections-018 (Fail-fast list: modCount, expectedModCount, Iterator contract, snapshot log).
- Kiểm tra kỹ thuật: TreeMap red-black tree O(log n), floorEntry/ceilingEntry/higherKey/lowerKey đúng ngữ nghĩa, view (headMap/tailMap/subMap) không copy dữ liệu, headMap.clear() xoá thật từ map gốc, ConcurrentSkipListMap cho thread-safe. Fail-fast: modCount/expectedModCount cơ chế, CME có thể im lặng khi xoá phần tử cuối, set không đổi modCount, Iterator contract (hasNext idempotent, next ném NoSuchElementException, remove sau next + cập nhật expectedModCount), fail-safe vs weakly consistent phân biệt đúng.
- Bài tập: RateHistory (floorEntry point-in-time, subMap inclusive snapshot), RecentEvents (tailMap đọc, headMap.clear() eviction), FailFastList (mảng grow, modCount, iterator CME), SnapshotLog (List.copyOf immutable snapshot) — reference pass tất cả test.
- Check questions: đáp án và giải thích đúng.
- Markup: đúng cú pháp {{code}}, ###, ~~~java, >, |table|; không backtick, không ${.
- Ngôn ngữ: thuật ngữ kỹ thuật giữ tiếng Anh theo quy chuẩn.
- Validation: node scripts/validate.js → OK (chỉ warning PATH có sẵn, không lỗi file mình sở hữu).
- Test: node scripts/test-lessons.js → collections-017, 018 pass (gồm trong 515/522 OK).
Không có lỗi kiến thức, không cần sửa nội dung.
