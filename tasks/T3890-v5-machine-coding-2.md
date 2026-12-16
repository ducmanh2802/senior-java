# T3890 — 4 bài machine coding có yêu cầu mở rộng (IR-11 phần 2)

Status: DONE
Agent: kilo
Owns: `js/data/algo.js`
After: T3889

Phần 2 của IR-11 trong docs/drafts/plan-v5/analyze-interview-rounds.md: 4 bài khác phần 1. Chạy `node scripts/test-algos.js`.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.`; `node scripts/check-owned.js tasks/<file này>` → `check-owned: OK`. KHÔNG commit.
Xong: đổi dòng `Status:` thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Da them 4 bai machine coding vao js/data/algo.js:
- algo-179: LRU Cache (hard, Machine coding)
- algo-180: Token Bucket Rate Limiter (hard, Machine coding)
- algo-181: Load Balancer with Health Checks (hard, Machine coding)
- algo-182: In-Memory KV Store with TTL (hard, Machine coding)

Tat ca 4 bai da pass test, validate OK, check-owned OK.
Reviewed-by: verify-only (code/UI task)
