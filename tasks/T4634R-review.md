# T4634R — Fact-check nội dung mới của T4634

Status: DONE
Agent: opencode
Owns: `js/data/q-devops.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4634 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Reviewed devops-311 (monorepo CI/CD <10p), devops-312 (image tối giản distroless/jlink), devops-313 (Kafka lag/age SLO, burn rate).
- devops-311: không có lỗi kỹ thuật, markup hoặc chữ nước ngoài. Cache khóa, tập ảnh hưởng, build-once/digest, SBOM/chữ ký, audit trail đều đúng cơ chế.
- devops-312: không có lỗi kỹ thuật, markup hoặc chữ nước ngoài. Distroless/jlink, native/JNI + musl vs glibc, font/tzdata/CA, read-only rootfs, smoke test, CVE/SBOM đều đúng.
- devops-313: không có lỗi kỹ thuật, markup hoặc chữ nước ngoài. Lag count vs age, burn rate công thức, phân biệt lỗi kỹ thuật/nghiệp vụ, synthetic e2e, replay idempotent đều đúng.
validate.js: không lỗi trong q-devops.js. check-owned: OK.
