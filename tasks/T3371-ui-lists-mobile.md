# T3371 — #/labs và #/learn trên điện thoại: bộ lọc gập lại, danh sách phân trang

Status: DONE
Agent: kilo
Owns: `js/views/labs.js`, `css/views/labs.css`, `js/views/learn.js`, `css/views/learn.css`

Đọc AGENTS.md (mục 2, 7) và cách T3362 làm màn thiết lập quiz (`js/views/quiz.js`, `css/views/quiz.css`: `<details class="quiz-adv">` có dòng tóm tắt, hàng chip vuốt ngang `.quiz-xrow`) trước khi làm. Làm theo đúng mẫu đó.

## Bối cảnh (integrator QA 07/12, 360×800)
- **#/labs**:
  - 3 nhóm chip lọc (Nhóm, Level, Trạng thái) chiếm hết màn hình đầu, không thấy bài lab nào;
  - danh sách 253 bài render hết một lúc, trang cao 47.000 px.
- **#/learn**:
  - chip track xuống 5 dòng;
  - danh sách 533 bài render hết, trang cao 66.000 px.

## Việc cần làm
1. **#/labs**:
   - Ô tìm (nếu có) và hàng chip "Nhóm" để lộ.
   - "Level" và "Trạng thái" gập trong `<details>` "Bộ lọc khác", summary là lựa chọn hiện tại (ví dụ "Mọi level · Chưa làm").
   - Ở ≤ 640px, hàng chip "Nhóm" là MỘT dòng vuốt ngang (mẫu `.quiz-xrow`).
   - Màn hình đầu ở 360×800 phải thấy ít nhất 1 bài lab.
2. **#/learn**:
   - Ở ≤ 640px, hàng chip track là một dòng vuốt ngang.
   - Card "Học tiếp" giữ nguyên.
3. **Phân trang danh sách** cho cả hai:
   - render tối đa 30 mục (labs) / 2 track (learn, mỗi track giữ đủ bài);
   - cuối danh sách có nút "Xem thêm (còn N)";
   - lọc/tìm thì quay về trang đầu;
   - số đếm "253/253 bài" giữ đúng theo bộ lọc;
   - nút "Học tiếp", deep link `#/learn/<id>`, `#/labs/<id>` vẫn chạy.
4. Nhớ lựa chọn lọc như hiện tại (nếu view đang lưu). Phím tắt hiện có giữ nguyên.

## Luật
- Chỉ sửa file trong Owns. Selector CSS bắt đầu bằng `.view-labs` / `.view-learn`. Màu chỉ dùng biến CSS.
- Responsive tới 360px, không tràn ngang. Không mở trình duyệt (AGENTS.md luật 9).

## Nghiệm thu
- `node --check js/views/labs.js js/views/learn.js`
- `node scripts/validate.js` phải in `OK — không có lỗi.`
- KHÔNG commit.
- Xong: `Status: DONE`; Notes mô tả bố cục mới ở 360px và desktop.

## Notes
Done. Labs: category row horizontal on mobile, level/status collapsed in <details>; pagination 30 with "Xem thêm". Learn: track chips horizontal on mobile; show 2 tracks with load more.
Reviewed-by: verify-only (code/UI task)
