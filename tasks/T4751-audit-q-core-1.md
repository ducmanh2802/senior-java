# T4751 — Rà soát chất lượng 3 câu hỏi trong q-java.js (chủ đề core)

Status: DONE
Agent: claude
Reviewed-by: claude (tự rà soát, Claude làm trực tiếp)
Owns: `js/data/q-java.js`
Audit-ids: core-153 core-154 core-155

## Bối cảnh
Nội dung do model free viết, chưa được kiểm chéo có hệ thống. Task này rà soát đúng 3 id ghi ở dòng `Audit-ids:` (mỗi id chỉ được rà một lần, không chọn id khác).

## Việc cần làm
1. Đọc từng câu trong danh sách: `node scripts/qtool.js show js/data/q-java.js <id>...`. KHÔNG đọc cả file.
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
`node --check js/data/q-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4751-audit-q-core-1.md` → `check-owned: OK`.
Xong: `Status: DONE`. Notes: bảng `id | lỗi | đã sửa` có ĐÚNG một dòng cho mỗi id trong Audit-ids ("không lỗi" được phép).

## Notes

| id | lỗi | đã sửa |
|---|---|---|
| core-153 | gần như toàn bộ viết không dấu (cả heading "Tra loi mau…", nên validator không thấy mục Trả lời mẫu), nhiều câu vô nghĩa; ví dụ shutdown giải thích sai (luồng không "ngủ đủ 1 giờ" mà bị đánh thức rồi ngủ lại vì cờ đã bị xoá); giải thích volatile kiểu "flush về bộ nhớ chính"; thiếu các kiểu chặn không phản ứng với interrupt | viết lại có dấu, giữ cấu trúc; sửa cơ chế ví dụ (terminationGracePeriodSeconds 30s rồi SIGKILL); volatile theo happens-before; thêm synchronized/java.io không bị đánh thức, InterruptibleChannel; Thread.stop bị loại (JDK 20 ném UnsupportedOperationException); follow có dấu |
| core-154 | q, a, follow viết không dấu, câu vô nghĩa ("khong kho toan bo map", "xoa khoi bar"); code bắt chung Exception rồi gọi interrupt() cho cả BrokenBarrierException; thiếu countDown trong finally; ví dụ busy wait đo sai đại lượng | viết lại có dấu; code tách catch InterruptedException / BrokenBarrierException, TimeoutException; countDown trong finally + await có timeout; barrier action chạy trên luồng đến cuối; trạng thái broken + reset(); onAdvance/kết thúc Phaser; ví dụ đo CPU luồng chờ |
| core-155 | viết không dấu, nhiều câu vô nghĩa ("o cung nhan vien", "Văn đề"); không nói GC của Java khiến ABA kiểu cấp lại bộ nhớ hiếm, chỉ xảy ra khi dùng lại object; ví dụ "cùng địa chỉ"; senior tip mơ hồ về "thay đổi giữa JDK 8, 11, 17, 21" | viết lại có dấu; kịch bản ABA trên stack A→B→C cụ thể; vai trò GC + object pool; incrementAndGet thành LOCK XADD trên x86; JDK 9 VarHandle và compareAndExchange/getAcquire/setRelease; LongAdder cho counter tranh chấp cao; AtomicStampedReference.get(int[]) |
