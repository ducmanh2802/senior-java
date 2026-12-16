# T3892 — Mock: chạy test + luồng clarify→approach→code→test (IR-05)

Status: DONE
Agent: kilo
Owns: `js/views/mock.js`

Làm phần view của IR-05 trong docs/drafts/plan-v5/analyze-interview-rounds.md.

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

Đã sửa `js/views/mock.js` (chỉ file này) để làm phần view IR-05:

1. **renderAlgoExtra** (mock.js:~618): Thêm nút "Chạy test" (`#mockRunTest`) bên cạnh Gợi ý/Lời giải, thêm div `#mockTestResult` hiển thị kết quả test đã lưu. Nếu đã chạy test trước đó, hiển thị badge passed/total.

2. **showQuestion** (mock.js:~547): Với item kiểu `algo`, hiển thị ô "Hướng tiếp cận + độ phức tạp" (`#mockApproach`, placeholder từ `mock.approachPh`) trước ô editor. Ô editor (`#mockNote`) bị `disabled` cho đến khi ô hướng tiếp cận có ≥2 dòng không trống (thông báo `mock.editorLock`). Nút "Xem đáp án/sample" thay bằng nút "Chạy test" trong công cụ.

3. **bindSession** (mock.js:~652): Gắn sự kiện input trên `#mockApproach` để lưu `S.approach[d.id]`, khóa/mở khóa editor theo số dòng. Gắn click `#mockRunTest` → `runTests(root)`.

4. **runTests** (mới, mock.js:~985): Lấy code từ editor, `App.code.assemble(code, algo.tests)`, `await App.ai.run(source)`, `App.code.parse(stdout)`. Lưu `{passed, total, allPassed}` vào `st.tests`, render `App.ui.runResult`, gợi ý điểm: 100% pass → 4, theo tỷ lệ pass nếu chưa hết.

5. **updateAiButtons** (mock.js:~895): Với algo, nút Chạy test bị disable khi đang bận, chưa viết approach ≥2 dòng, chưa có code, hoặc algo không có tests.

6. **suggestRate** (mock.js:~921): Với algo, mỗi gợi ý dùng giảm gợi ý điểm (n = min(n, 4 - hintsUsed)); chưa pass hết test thì giới hạn ở 3.

7. **showHint** (mock.js:~774): Tăng `st.hintsUsed` mỗi lần nhấn Gợi ý.

8. **rate** (mock.js:~1118): Lưu `tests` (algo) và `followups: []` (algo) vào kết quả phiên.

validate.js → OK, check-owned.js → OK (không có file js/data sở hữu).
Reviewed-by: verify-only (code/UI task)
