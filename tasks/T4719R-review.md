# T4719R — Fact-check nội dung mới của T4719

Status: DONE
Agent: opencode
Owns: `js/data/q-autotest.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4719 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
- Đã fact-check 4 câu mới của T4719 trong `js/data/q-autotest.js` (autotest-046..049, xem `git diff HEAD`).
- autotest-046: không có lỗi kiến thức/markup (đã đối chiếu API Playwright Java: `NewContextOptions.setStorageStatePath`, `BrowserContext`/`Page` AutoCloseable, `PlaywrightAssertions.assertThat(locator).isVisible()`, `addInitScript`; storageState không lưu sessionStorage, có tuỳ chọn IndexedDB ở bản mới).
- autotest-047: không có lỗi kiến thức/markup (run id/worker id, `System.getenv().getOrDefault`, `JdbcTemplate.update` tham số hoá, `@TestMethodOrder(MethodOrderer.Random.class)`, `--workers`/`--grep` của Playwright Test đều đúng).
- autotest-048: sửa 1 lỗi số liệu tự mâu thuẫn trong "Ví dụ đời thực": câu gốc ghi "suite 32 phút, shard chậm nhất 41 phút" (pipeline chạy song song không thể ngắn hơn shard chậm nhất) → đổi thành "thời lượng trung bình mỗi shard 32 phút, shard chậm nhất 41 phút ... nên pipeline kéo dài 41 phút". Thuật toán LPT, độ phức tạp, JUnit XML/Surefire, tag quarantine đều đúng.
- autotest-049: không có lỗi kiến thức/markup (OpenAPI/JSON Schema/Avro, Pact/PactFlow, Spring Cloud Contract Groovy/YAML, schema registry compatibility BACKWARD/FORWARD, can-I-deploy đều đúng; sơ đồ ~~~seq hợp lệ; 6 link refs mới đều HTTP 200).
- Không sửa nội dung HEAD; không thêm/xoá câu. `node scripts/check-owned.js tasks/T4719R-review.md` → OK. `node scripts/validate.js` còn báo lỗi ở `js/data/sdlc.js` (sdlc-014 thiếu task/answer, ký tự lạ "流程") — file của task khác trong working tree, không thuộc quyền sở hữu của task này; mọi mục khác không có lỗi.
