# T3060R — Fact-check nội dung mới của T3060

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3060 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
không có lỗi. Ba câu hỏi mới (modern-086, modern-087, modern-088) đều chính xác về mặt kỹ thuật:
- modern-086: JPMS (module-info, exports vs opens, requires transitive/static, classpath/module path, unnamed/automatic module, split package, Spring/Hibernate cần opens cho reflection)
- modern-087: jdeps/jlink custom runtime (--add-modules, đo image, bẫy thiếu jdk.crypto.ec/java.naming/java.instrument)
- modern-088: Strong encapsulation JDK 17 (JEP 403), InaccessibleObjectException, chẩn đoán bằng jdeps --jdk-internals, sửa ưu tiên nâng thư viện → --add-opens hẹp ALL-UNNAMED → --add-exports
Markup hợp lệ, không có backtick/${ trong template literal, refs là tài liệu chính thức Oracle/OpenJDK. Validate OK.
