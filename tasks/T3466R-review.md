# T3466R — Fact-check nội dung mới của T3466

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3466 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 4 câu MỚI của T3466 trong `js/data/q-java.js` (collections-064/065/066/067) đối chiếu semantics Java 17/21 (ArrayList grow theo `oldCapacity + (oldCapacity >> 1)` rồi làm tròn khởi tạo 10 ở lần add đầu; HashMap spread `h ^ (h >>> 16)`, index `(n-1) & hash`, threshold `capacity × 0,75`, treeify/lo-hi split từ Java 8; ArrayList iterator `modCount`/`expectedModCount`, `hasNext()` không check modCount nên xoá ở phần tử cuối có thể im lặng kết thúc vòng lặp; LinkedList `get(i)` duyệt từ đầu/cuối tuỳ điểm gần hơn, `addFirst`/`addLast`/unlink tại node đã biết là O(1)). Các API nêu trong câu/code (`System.arraycopy`, `ArrayDeque.addFirst`, `removeIf`, `toList()`, pattern matching cho `instanceof`) đều có thật ở Java 17/21; các id tham chiếu chéo (collections-001/002/003/007/031/034/035) đều tồn tại và đúng chủ đề; không có ký tự nước ngoài lẫn vào, không có lỗi markup/sơ đồ ~~~flow.

Lỗi đã sửa trực tiếp (2 chỗ, cùng ở collections-065):
- `q`: "nằm chung một chố" → "nằm chung một chỗ" (typo).
- Bước 4 (Resize): "(ngăn thứ 13 ở capacity 16)" → "(phần tử thứ 13 ở capacity 16)" — ngưỡng vượt ở phần tử thứ 13 được chèn vào (size 13 > 16 × 0,75), không phải ngăn thứ 13.

Ngoài 2 điểm trên không có lỗi kiến thức/API/số liệu/cơ chế nào trong 4 câu mới.

Kiểm tra:
- `node --check js/data/q-java.js` → OK.
- `node scripts/check-owned.js tasks/T3466R-review.md` → check-owned: OK.
- `node scripts/validate.js` (toàn cục, worktree dùng chung nhiều agent): không có lỗi nào thuộc `q-java.js`; validate còn báo lỗi ở file ngoài phạm vi sở hữu của task này (lessons-jvm-040/044/045/046, labs-incident.clean.js chưa khai báo trong data-manifest) — thuộc task khác đang làm dở trong cùng worktree, không sửa theo luật sở hữu file. Cảnh báo "related-index/search-index đã cũ" cũng thuộc phần đó.

