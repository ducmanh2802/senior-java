# T4770 — Sửa 2 chỗ sai kỹ thuật trong q-spring-data.js (jpa-009, jpa-076) + rà batch_versioned_data

Status: DONE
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
- Sửa jpa-009: thay lời khuyên "viết ArchUnit rule cấm @Data/@EqualsAndHashCode trên class @Entity" (chạy không được vì Lombok annotation có @Retention(SOURCE), ArchUnit chỉ đọc bytecode) bằng cách làm được: dùng lombok.config (lombok.data.flagUsage = error, lombok.equalsAndHashCode.flagUsage = error) hoặc kiểm tra mức source (Checkstyle/PMD riêng, test quét file .java).
- Sửa jpa-076: hibernate.jdbc.batch_versioned_data mặc định là true từ Hibernate 5 (Hibernate 6 docs: thường là true, có thể khác tuỳ Dialect), không phải tắt; thêm ý Hibernate 7 (Spring Boot 4.x) đã bỏ khoá này (HHH-18621), cấu hình cũ bị bỏ qua. Cập nhật bảng "cái gì phá batch" và Trả lời mẫu cho khớp.
- Rà batch_versioned_data tại jpa-005, jpa-013, jpa-047, jpa-103, jpa-112: bổ sung ghi chú "mặc định đã là true ở Hibernate 6.x; Hibernate 7 bỏ khoá này"; không trùng id, không đổi id, số câu không đổi (396 trước = 396 sau).
- KHÔNG commit.
- Claude 2027-01-01: reviewed và commit cùng audit T4782 (xem Notes của task đó).
- Claude 2027-01-02 (run này): kiểm tra lại toàn bộ nội dung trong `js/data/q-spring-data.js` (không phải sửa lại từ đầu, vì bản đúng đã có ở HEAD từ run trước). `jpa-009`: lời khuyên đã đổi từ ArchUnit cấm annotation sang `lombok.config` (`lombok.data.flagUsage = error`, `lombok.equalsAndHashCode.flagUsage = error`) hoặc kiểm tra mức source bằng Checkstyle/PMD/test quét file `.java`, và ghi rõ ArchUnit không thấy annotation Lombok vì `@Retention(SOURCE)`. `jpa-076`: đã ghi `batch_versioned_data` mặc định `true` từ Hibernate 5/6 (không phải tắt), chỉ đặt `false` khi driver trả `SUCCESS_NO_INFO` (-2), và Hibernate 7 (Spring Boot 4.x) đã bỏ khoá này (HHH-18621) nên cấu hình cũ bị bỏ qua; bảng "cái gì phá batch" và Trả lời mẫu đã khớp.
- Rà `batch_versioned_data` thêm `jpa-069` và xác nhận lại `jpa-005`, `jpa-013`, `jpa-047`, `jpa-090`, `jpa-103`, `jpa-112`: không còn chỗ nào khẳng định "phải bật vì mặc định tắt"; các chỗ có cấu hình YAML ví dụ đã thêm ghi chú "mặc định đã là true ở Hibernate 6.x; chỉ false nếu driver trả -2; Hibernate 7 bỏ khoá". Đối chiếu `lesson-jpa-047` (`js/data/lessons-jpa.js`): khớp (mặc định true, -2 lọt xung đột, Hibernate 7 bỏ khoá). Số câu trong file không đổi (396).
- Chạy: `node --check js/data/q-spring-data.js` OK; `node scripts/qtool.js check js/data/q-spring-data.js jpa-009 jpa-076` → `check: OK`; `node scripts/build-light-index.js` OK (chỉ cảnh báo lỗi có sẵn của file khác); `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T4770-fix-facts-q-spring-data-jpa.md` → `check-owned: OK`. KHÔNG commit.
