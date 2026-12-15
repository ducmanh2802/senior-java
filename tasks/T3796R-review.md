# T3796R — Fact-check nội dung mới của T3796

Status: DONE
Agent: opencode
Owns: `js/data/lessons-collections.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3796 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Review 2 bài học mới (lesson-collections-024 TreeMap/NavigableMap, lesson-collections-025 Iterator fail-fast) trong js/data/lessons-collections.js.
- Không có lỗi kiến thức: descendingMap/descendingKeySet/descendingIterator là view không sao chép; pollFirstEntry/pollLastEntry O(log n), trả null khi rỗng; headMap(beforeTime, true) bao gồm mốc; firstEntry().setValue() ném UnsupportedOperationException (đã xác thực thực nghiệm trên JDK 17 CI) → giữ nguyên nội dung lesson-024.
- lesson-025: CME chỉ ném trong next() (không phải hasNext()), sửa cấu trúc tăng modCount còn sửa giá trị không, iterator.remove() an toàn, modCount không volatile → tất cả đúng.
- Không có lỗi markup (không backtick/`${` trong template literal, node --check OK), không foreign-word, không số liệu vô căn cứ, các ID related (collections-004, collections-011) là câu hỏi thật.
- node scripts/build-light-index.js → OK; node scripts/validate.js → OK; node scripts/test-lessons.js → 674/674; node scripts/check-owned.js → OK.
Không sửa file vì không phát hiện lỗi kỹ thuật cần sửa.
