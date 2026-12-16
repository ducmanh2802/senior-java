# T3895 — Nhiệm vụ "Hôm nay" tự đánh dấu xong (UX-10)

Status: DONE
Agent: kilo
Owns: `js/views/dashboard.js`
After: T3894

Làm theo đề xuất UX-10 trong docs/drafts/plan-v5/analyze-ux-flow.md, giữ checkbox tay.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check` file sở hữu; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/<file này>` → OK. Không mở trình duyệt. Escape dữ liệu bằng App.esc. KHÔNG commit.
Xong: `Status: DONE`, Notes ghi đã đổi gì (hàm/dòng) để integrator test UI.

## Notes

Đã triển khai UX-10 trong js/views/dashboard.js: mục "Hôm nay" tự suy ra `done` theo hoạt động thật hôm nay, vẫn giữ checkbox tay (`done = auto || manual`). Áp dụng cho 3 nguồn srs, job, assess.

Thêm helpers (sau coreStats, ~dòng 414): `todayStart()`, `gradedToday(id)` (progress.t ≥ startOfDay hôm nay), `allGraded(ids)`, `dailyCount(kind)`, `knownOrGraded(id)`.

- srsToday(): review/core → allGraded(it.ids); lesson/algo/sd → knownOrGraded(it.id); speak → gradedToday(it.drill||it.q); mock → dailyCount('mock')>0; quiz → dailyCount('quiz')>0.
- jobToday(): mock → daily.mock>0; quiz → daily.quiz>0; flash → daily.review>0; plan giữ manual.
- assessToday(): lesson → knownOrGraded(it.id); questions/review → ≥1 câu trong topic có progress.t hôm nay; quiz → daily.quiz>0.

Verify: node --check js/views/dashboard.js (OK), node scripts/validate.js (OK — không có lỗi), node scripts/check-owned.js (exit 0, task không sở hữu js/data). Không sửa file khác, không commit.
Reviewed-by: verify-only (code/UI task)
