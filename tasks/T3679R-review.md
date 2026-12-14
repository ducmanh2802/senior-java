# T3679R — Fact-check nội dung mới của T3679

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3679 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

- **core-051** (Optional): (1) Đảo ngược phiên bản `orElseThrow` — bản không tham số (`NoSuchElementException`) có từ **Java 10**, bản nhận `Supplier` đã có từ **Java 8** (Oracle Javadoc `Optional.orElseThrow()` “Since: 10”); nội dung mới ghi ngược, đã sửa hai mốc này cho đúng. (2) Bullet JPA/Jackson: “Hibernate không proxy được…” sai cơ chế và shape `{present, value}` sai — JPA/Hibernate không hỗ trợ sẵn `Optional` làm basic attribute (cần converter/map kiểu thật rồi bọc ở getter), Jackson bản cũ thiếu `Jdk8Module` sinh object lồng `{"present": true}` làm mất giá trị thật; đã sửa đúng hai ý này.
- Phần nội dung mới còn lại đã fact-check, không có lỗi kiến thức: cache wrapper (`Long` -128..127, `Float`/`Double` không cache), varargs generic tạo mảng tại call site theo erasure, reifiable/`Collections.emptyList()` generic inference, `Comparator<? super T>`, `Optional.stream()` từ Java 9, `equals` phải `public` + hashCode chỉ dùng field cha không vi phạm contract, metadata validation/OpenAPI quét bằng reflection runtime, `ObjectInputFilter` (Java 9, JEP 290), intern gây OOM heap, `BigDecimal` scale trong `HashSet`/thuế 8.000 đồng = 8000.00, `String.hashIsZero`, Latin-1 không chứa `ữ` U+1EEF, recipe concat trong `BootstrapMethods`.
- Kiểm tra: `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/T3679R-review.md` → `check-owned: OK (js/data/q-java.js)`. Không sửa văn phong/nội dung ở HEAD, không thêm/xoá mục.
