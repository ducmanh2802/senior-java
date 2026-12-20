# T4130R — Fact-check nội dung mới của T4130

Status: DONE
Agent: opencode
Owns: `js/data/q-java.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4130 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
`node scripts/validate.js` → `OK — không có lỗi.`
`node scripts/check-owned.js tasks/T4130R-review.md` → `check-owned: OK (js/data/q-java.js)`
`node --check js/data/q-java.js` → OK. `node scripts/build-light-index.js` → chạy lại, `js/data/index-light.js` khớp dữ liệu.

## Notes

Đã rà toàn bộ nội dung mới trong `git diff HEAD -- js/data/q-java.js` (6 id có thay đổi: modern-031, 032, 033, 034, 035, 037). Chỉ sửa 1 lỗi kỹ thuật ở modern-035; các id còn lại không có lỗi.

| id | lỗi | đã sửa |
|---|---|---|
| modern-031 | không lỗi (đoạn review `get(size()-1)` trên List đúng, không dùng được cho Deque) | không sửa |
| modern-032 | không lỗi (bullet "pattern primitive" đã đúng: JDK 21 không có pattern primitive, JEP 455 chỉ preview từ 23) | không sửa |
| modern-033 | không lỗi (JEP 430/459 bị rút, không có trong JDK ổn định) | không sửa |
| modern-034 | không lỗi (ScopedValue final JDK 25/JEP 506; StructuredTaskScope preview JDK 25/JEP 505; fork trong StructuredTaskScope kế thừa binding của cha) | không sửa |
| modern-035 | lỗi: bản T4130 ghi "JDK 24+ mặc định generational" — sai; JEP 474 (JDK 23) mới làm generational mặc định, JEP 490 (JDK 24) mới bỏ non-generational. Sửa 3 chỗ: Tóm tắt, Cách bật, Trả lời mẫu. | đã sửa |
| modern-037 | không lỗi (text block strip indentation, `\s`, PreparedStatement cho tham số) | không sửa |

Ghi chú: không đổi id, không thêm/bỏ object, không sửa file ngoài `js/data/q-java.js` (chỉ chạy `build-light-index.js` để index khớp); không commit.
