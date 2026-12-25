# T4695 — Tách góc các câu flaky test trùng nhau: testing-072, testing-076, testing-084
Status: TODO
Agent: claude
Owns: `js/data/q-soft.js`

## Mô tả
Reviewer T4667/T4682 báo: testing-072 và testing-076 gần như cùng một câu (test fail 1/30, vai lead, cùng "quy trình 5 bước", Senior tip gần như nguyên văn); testing-084 trùng chủ đề với cả hai, và ví dụ đời thực của 084 dùng lại đúng đội và số liệu của testing-080 (15 dev, 3000 test, 12% → 0,8%). AGENTS.md mục 6: không trùng nội dung với câu đã có.

Sửa 3 câu để mỗi câu một góc riêng. Giữ nguyên id và level; được viết lại `q`, `a`, `follow`, `tags` của đúng 3 id này. Không đụng id khác. Không xoá câu (người học đã có tiến độ ôn theo id).
- **testing-072 (lead) — điều tra một test flaky cụ thể:** tái hiện (xác suất 1-(29/30)^n, số lần chạy cần thiết), thu bằng chứng (log, seed, thứ tự chạy, thời điểm), phân loại nguyên nhân, quarantine có owner, cách nói với team để giữ niềm tin vào pipeline. Không lặp quy trình tổ chức của testing-080.
- **testing-076 (lead) — chạy song song an toàn:** JUnit 5 parallel (junit-platform.properties: mode, ClassOrderer/MethodOrderer random, seed), `@ResourceLock` / `@Isolated`, trạng thái chia sẻ (static, singleton, Spring context cache, DB dùng chung), cô lập dữ liệu (schema/tenant riêng, id ngẫu nhiên, truncate theo test), Testcontainers theo fork. Khác testing-088 (senior, phát hiện/phân biệt) ở chỗ tập trung thiết kế bộ test để chạy song song quy mô lớn.
- **testing-084 (lead) — flaky do thời gian:** `Clock` injection, múi giờ/DST, `LocalDate.now()` qua nửa đêm UTC, chờ async bằng Awaitility thay vì `Thread.sleep`, timeout trên CI chậm, thời gian hết hạn token/cache. Sửa `q` cho đúng góc này. Ví dụ đời thực mới (đội, số liệu khác testing-080).

## Nghiệm thu
- Mỗi câu đủ **Tóm tắt:**, ### Ví dụ đời thực (số liệu riêng), ### Trả lời mẫu khi phỏng vấn (150–220 từ), > Senior tip: ở cuối; code ngắn biên dịch được với JDK 17 (stub nếu cần).
- Đọc lại testing-080 và testing-088: không trùng đoạn, ví dụ hay Senior tip với chúng và với nhau.
- `node scripts/check-owned.js tasks/T4695-fix-q-soft-flaky-overlap.md` → `check-owned: OK`.

## Notes
