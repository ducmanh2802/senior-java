# T3589 — 6 câu phỏng vấn Clean code / Pattern tiếp theo (patterns-007..012)

Status: DONE
Agent: (free)
After: T3583
Owns: `js/data/q-patterns.js`

## Việc cần làm
Đọc file task T3583 (cùng định dạng, cùng yêu cầu chất lượng và cách kiểm tra) và phần đã thêm ở task đó để **không trùng ý**, id nối tiếp.
Chủ đề: composition over inheritance; Template Method vs Strategy; Observer vs message broker (ApplicationEvent vs Kafka); Builder vs constructor telescoping vs record; refactor code legacy không test (seam, sprout method, wrap method); code review checklist cho team (lead). Mỗi câu có sơ đồ ~~~flow/~~~seq.

## Kiểm tra
Như task T3583; cuối cùng `node scripts/build-light-index.js` (nếu đổi dữ liệu câu hỏi/bài học/quiz) và `node scripts/validate.js` → OK.

## Notes

- Đã thêm `patterns-007..012` vào `js/data/q-patterns.js` (2 mid, 3 senior, 1 lead), nối tiếp `001..006` của T3583 và không trùng ý: 007 composition over inheritance (mid), 008 Template Method vs Strategy (senior), 009 Observer/ApplicationEvent vs Kafka (senior), 010 Builder vs telescoping constructor vs record (mid), 011 seam/Sprout Method/Wrap Method cho legacy không test được (senior), 012 checklist code review cho team (lead).
- Mỗi câu: mở đầu **Tóm tắt:**, giải thích thuật ngữ lần đầu xuất hiện kèm ví dụ đời thường (đặc biệt Kafka/topic/partition/offset/consumer group ở 009 viết từ đầu cho người chưa dùng), ít nhất một sơ đồ `~~~flow`/`~~~seq`, bảng so sánh hoặc cây quyết định, code trước/sau ngắn, `### Ví dụ đời thực` có số liệu, `### Trả lời mẫu khi phỏng vấn`, `> Senior tip:`, `### Lỗi hay gặp`, 3 `follow`, `tags`, 3 `refs`. Câu 011 cố ý đi theo trục Feathers (seam/sprout/wrap) để bổ sung cho 002 (characterization/extract/strangler) chứ không lặp.
- `node scripts/check-links.mjs q-patterns.js`: 36 link, hỏng 0, cảnh báo 2 (Baeldung trả 403 cho bot ở patterns-007; link thật tồn tại, đã đối chiếu qua tìm kiếm). Đã thay 5 link 404/DNS ở bản nháp đầu (Refactoring.Guru composition, joshuabloch.com, Spring application-events cũ, pragprog bản cũ, Fowler LegacyCode cũ) bằng URL đã kiểm chứng (Baeldung, Spring context-introduction, Pearson, Fowler LegacySeam).
- `node scripts/build-light-index.js` đã chạy; `node scripts/validate.js` → `OK — không có lỗi.` (topic patterns hiện 12 câu). Validate còn 2 cảnh báo index cũ (`related-index.js`, `search-index.js`) không thuộc phạm vi task này (task chỉ yêu cầu build-light-index như T3583), không tự sửa; integrator chạy hai script build đó khi tích hợp.
- `node scripts/check-owned.js tasks/T3589-q-patterns-2.md` → `check-owned: OK (js/data/q-patterns.js)`.
Reviewed-by: kilo (T3589R)
