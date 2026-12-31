# T4770 — Sửa 2 chỗ sai kỹ thuật trong q-spring-data.js (jpa-009, jpa-076) + rà batch_versioned_data

Status: TODO
Agent: kilo
Owns: `js/data/q-spring-data.js`

Reviewer phản biện của T4762 (31/12/2026) phát hiện các lỗi sau trong câu hỏi đã có:

1. **jpa-009** (khoảng dòng 1630): khuyên "viết ArchUnit rule cấm @Data/@EqualsAndHashCode trên class @Entity". Cách này **không chạy được**: annotation Lombok có `@Retention(SOURCE)`, không còn trong bytecode, mà ArchUnit chỉ đọc bytecode. Sửa thành cách làm được, ví dụ: cấu hình `lombok.config` hoặc kiểm tra ở mức source (Checkstyle/PMD/Error Prone, hoặc một test quét source), hoặc ArchUnit kiểm tra method `equals`/`hashCode` sinh ra trong class `@Entity`. Chỉ ghi cách bạn chắc chắn đúng.
2. **jpa-076**: nói `hibernate.jdbc.batch_versioned_data` **mặc định tắt**. Sai: từ Hibernate 5 trở đi mặc định là `true` (Hibernate 6 docs: mặc định true, có thể khác tuỳ Dialect). Thêm ý: Hibernate 7 (Spring Boot 4.x) đã bỏ khoá này (HHH-18621), Hibernate 7 bỏ qua nếu còn đặt. Đối chiếu bài học `lesson-jpa-047` trong `js/data/lessons-jpa.js` (đã kiểm theo mã nguồn Hibernate 6.6/7.1) để viết cho khớp.
3. Rà các id còn lại có nhắc `batch_versioned_data`: jpa-005, jpa-013, jpa-047, jpa-069, jpa-090, jpa-103, jpa-112. Chỗ nào khẳng định "phải bật vì mặc định tắt" thì sửa câu đó cho đúng (giữ cấu hình YAML ví dụ được, chỉ thêm ghi chú "mặc định đã là true ở Hibernate 6.x; Hibernate 7 bỏ khoá này"). Chỗ nào đã đúng thì để nguyên.

## Luật
- Đọc AGENTS.md trước (mục 4, 5, 6).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ**. Không lẫn chữ Trung/Nhật/Hàn.
- **Chỉ sửa các id được liệt kê**, chỉ sửa câu sai (không viết lại cả đáp án, không đổi id, không xoá mục, không sửa file khác). Đếm số câu trước/sau phải bằng nhau.
- Không backtick, không `${` trong template literal.
- Đọc bằng `node scripts/qtool.js show js/data/q-spring-data.js <id>`. KHÔNG đọc cả file. File tạm đặt trong `.tmp/`.

## Nghiệm thu
`node --check js/data/q-spring-data.js`; `node scripts/qtool.js check js/data/q-spring-data.js jpa-009 jpa-076`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4770-fix-facts-q-spring-data-jpa.md` → `check-owned: OK`. KHÔNG commit.
Xong: sửa dòng `Status:` thành `Status: DONE`, Notes liệt kê id nào đã sửa câu nào.

## Notes
- Claude 31/12/2026: tạo task từ "remaining concerns" của review T4762.
