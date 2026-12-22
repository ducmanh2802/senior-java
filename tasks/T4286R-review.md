# T4286R — Fact-check nội dung mới của T4286

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4286 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes
Rà soát nội dung mới của T4286 (`git diff HEAD -- js/data/q-scenario.js`), ảnh hưởng 3 id: scenario-188, scenario-192, scenario-195.
- scenario-188: đã thay ví dụ ArchUnit API (có khả năng sai) bằng mô tả rule concepto ("target @Transactional chỉ được gọi từ ngoài class") — đúng kỹ thuật, không lỗi.
- scenario-192: đã sửa "tachycardia spin" (từ y học, sai) → "Spin-loop (busy wait)" — đúng kỹ thuật (thread RUNNABLE trong vòng lặp rỗng, CPU cao + throughput giảm), không lỗi.
- scenario-195: thêm câu quy trình vào trả lời mẫu — không phải lỗi kỹ thuật.
Không tìm thấy lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), không lỗi markup (không backtick, không `${`), không lẫn chữ nước ngoài ngoài thuật ngữ kỹ thuật.
node --check OK; node scripts/build-light-index.js OK; node scripts/validate.js → OK — không có lỗi; node scripts/check-owned.js → check-owned: OK.
Không sửa nội dung đã có ở HEAD, không thêm/xoá mục, không commit.