# T2955R — Fact-check nội dung mới của T2955

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T2955 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Đã fact-check 6 câu mới (jpa-100 … jpa-105). Nội dung kỹ thuật ĐÚNG, không có lỗi API/flag bịa, mặc định sai hay cơ chế nói ngược:
- jpa-100: `@Basic(fetch=LAZY)` chỉ hoãn nạp cột sau bytecode enhancement (hibernate-enhance-maven-plugin, `enableLazyInitialization`); `@LazyGroup`, `@Lob` mặc định EAGER, `LazyInitializationException` ngoài session — đều đúng.
- jpa-101: `@SecondaryTable` + `@PrimaryKeyJoinColumn`, Hibernate đọc bằng LEFT OUTER JOIN (đã xác minh qua docs), ghi 2 bảng trong 1 transaction, cột phụ null khi thiếu hàng — đúng.
- jpa-102: `@ElementCollection`/`@CollectionTable` phần tử không có id/version, xoá-cũ-chèn-lại toàn bộ khi collection đổi — đúng.
- jpa-103: điều kiện batching (SEQUENCE+pooled optimizer, không IDENTITY, order_inserts, không auto-flush sớm), `allocationSize` khớp increment, `StatelessSession`, `batch_versioned_data`, logger `BatchingBatch`/`generate_statistics` — đúng.
- jpa-104: constructor expression + aggregate, `MultipleBagFetchException` khi join fetch nhiều List, `HHH000104` phân trang trong bộ nhớ — đúng.
- jpa-105: 4 concurrency strategy L2, `READ_ONLY` không TTL/không hết hạn, L2 không invalidate khi ghi ngoài Hibernate, Spring Cache + TTL — đúng.

Lỗi đã sửa:
- jpa-102: sửa chuỗi bị lỗi gõ phím "giá trị thuần uitsở hữu" → "giá trị thuần của chủ sở hữu".

Không sửa nội dung đã có ở HEAD, không thêm/xoá mục. `node --check js/data/q-spring-data.js` OK. `node scripts/validate.js`: không có lỗi nào thuộc file này; các lỗi còn lại (q-security.js, lessons-security.js lỗi cú pháp; projects.js/path.js tham chiếu lesson-security; index-light.js cũ) đều thuộc task khác đang chạy song song, không sở hữu bởi T2955R. Không chạy build-light-index vì file do integrator sở hữu và việc sửa chỉ là text trong đáp án (không đổi số lượng/câu hỏi).
