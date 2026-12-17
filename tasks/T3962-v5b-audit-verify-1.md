# T3962 — Kiểm chứng số liệu các báo cáo audit đợt 1

Status: DONE
Agent: kilo
Owns: `docs/drafts/plan-v5/audit-verify-1.md`

Với MỖI mục trong docs/drafts/plan-v5/audit-*.md: đếm lại bằng node -e (nạp data như scripts/browser-shim.js) xem kết luận có đúng không. Ghi bảng: mã | kết luận audit | số đếm thật | đúng/sai/một phần | ghi chú. Đã biết sai: CJ-01 (Java 25 LÀ LTS), CF-01 (jpa có 40 bài học), CF-02 (security có 87 quiz), CA-08 (aws có 143 quiz). Kiểm kỹ CA-02: các file quiz-cca*, ccap*, ccao*, ccdv* thật sự là đề chứng chỉ gì, topic có gán đúng không.

## Luật
- Đọc AGENTS.md trước. **Tiếng Việt CÓ DẤU đầy đủ.**
- Chỉ sửa file trong Owns. Cần đổi file khác (core, index.html, base.css, data-manifest) thì ghi đề xuất vào Notes, không tự sửa.
- File data: chỉ THÊM, không sửa/xoá mục có sẵn. Không backtick, không `${` trong template literal.
- Kiến thức phải đúng (Java 17/21/25, Spring Boot 3.x/4.x). Không chắc thì viết ở mức nguyên lý.
- KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
Chỉ ĐỌC code/data, chỉ GHI file trong Owns. KHÔNG commit.
Xong: Status: DONE.

## Notes

DONE 17/12/2026: đã kiểm chứng 61/61 mục của 6 báo cáo audit-*.md bằng node + browser-shim (đếm id/topic/level/seen/refs/độ dài, kích thước file, HEAD fallback cho 2 file đang sửa). Kết quả: 37 đúng, 14 một phần, 10 sai. Bốn mục đã biết sai (CJ-01, CF-01, CF-02, CA-08) đều đúng là sai; CA-02 sai hơn dự kiến: 1.209 câu cert là Claude (CCA-F/CCAO-F/CCAR-P/CCDV-F) của Anthropic, không phải AWS, và topic `claude` là chủ đề đúng nên đề xuất đổi sang `aws` là sai. Chi tiết bảng và deep-dive CA-02/CJ-01 trong `docs/drafts/plan-v5/audit-verify-1.md`.

Lưu ý khi DONE: `node scripts/validate.js` vẫn exit 1 **không do file này** — do `js/data/q-banking.js` (dòng ~5130) và `js/data/sd-problems.js` (dòng ~20252) đang có lỗi cú pháp do người khác đang sửa (working tree), làm mất 171 câu banking nên các `related banking-*` không khớp, và do `index-light.js`/`related-index.js`/`search-index.js` chưa rebuild. Hai file data này không thuộc Owns nên không sửa. Khi chúng ổn và integrator chạy 3 script build-*-index, validate nên về OK. `node scripts/check-owned.js tasks/T3962-v5b-audit-verify-1.md` → `check-owned: no js/data file owned, nothing to check` (exit 0). Không commit, không stash/checkout/reset.
Reviewed-by: verify-only (code/UI task)
