# T3903R — Fact-check nội dung mới của T3903

Status: DONE
Agent: opencode
Owns: `js/data/q-spring-data.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3903 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Không có lỗi kiến thức trong nội dung mới của js/data/q-spring-data.js (flush/clear/refresh, OSIV, batch fetch, bulk @Modifying, readOnly=true): tất cả cờ/API (spring.jpa.open-in-view, hibernate.default_batch_fetch_size, @Modifying(flushAutomatically|clearAutomatically), @BatchSize, EntityGraph, JOIN FETCH, @PreUpdate, @Version, DELAYED_ACQUISITION_AND_HOLD, HHH000104, MultipleBagFetchException, datasource-proxy) và cơ chế đúng, không số liệu vô căn cứ mới, không markup lỗi, không chữ nước ngoài ngoài thuật ngữ kỹ thuật. Không sửa nội dung. Lỗi validate còn lại (q-soft.js, lessons-testing.js, projects.js, path.js, index cũ) nằm ngoài file sở hữu task, không chạm.
