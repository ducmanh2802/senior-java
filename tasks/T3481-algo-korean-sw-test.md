# T3481 — 3 bài thuật toán kiểu "SW competency test" (mô phỏng, BFS trạng thái, backtracking) vào algo.js

Status: DONE
Agent: kilo
Owns: `js/data/algo.js`

## Vì sao
Vòng coding của Samsung R&D Vietnam (xem companies.js) là đề dài 1–2 trang, nặng đọc hiểu + cài đặt cẩn thận. algo.js mới có ~2 bài Simulation.

## Việc cần làm
Thêm **3 bài** `algo-NNN` (nối tiếp id lớn nhất), đủ `starter` + `tests` (≥ 5 case, gồm biên) theo AGENTS.md mục 4/9 và tasks/T18-algo-tests.md:
1. `medium`, pattern `Simulation`: xe AGV trong nhà máy chạy theo chuỗi lệnh trên lưới, có vật cản, băng chuyền đẩy, pin giảm theo bước; trả về trạng thái cuối. Đề dài, nhiều luật nhỏ, ví dụ minh hoạ từng bước.
2. `medium`, pattern `BFS`: đường ngắn nhất trên lưới với trạng thái (vị trí + pin còn lại, có trạm sạc), BFS trên không gian (r, c, pin).
3. `hard`, pattern `Backtracking`: phân N công việc cho M máy với ràng buộc, cắt nhánh (pruning) để chạy kịp.
Đề **tự nghĩ, bối cảnh nhà máy/kho hư cấu**; KHÔNG dựng lại đề có sẵn của SWEA/Baekjoon/LeetCode (tránh bối cảnh nổi tiếng: robot hút bụi, rắn, camera giám sát, giao gà). `solution` có ### Ý tưởng, ~~~java, ### Lưu ý khi phỏng vấn (đọc đề kỹ, liệt kê luật thành checklist, test tay biên; luyện thêm tự cài queue bằng mảng vì một số kỳ thi level cao hạn chế thư viện). Chạy `node scripts/test-algos.js` cho 3 bài mới.

## Luật
- Đọc AGENTS.md trước (mục 4–6; lab mục 10; bug mục 17; algo mục 4 + 9).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ.** Thuật ngữ kỹ thuật giữ tiếng Anh. Không chèn chữ Hán/Nga/Ả Rập/Thái (validate báo lỗi "ký tự lạ").
- **Chỉ THÊM** vào file sở hữu (Edit chèn trước dòng `);` hoặc `];` cuối file; KHÔNG Write lại cả file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau.
- Không backtick, không `${` trong template literal; inline code dùng {{code}}, không lồng `{ }` trong {{…}} (code có ngoặc nhọn thì dùng ~~~java). Chạy `node --check <file>` sau mỗi lần ghi.
- Bối cảnh dùng **công ty hư cấu** (ví dụ "tập đoàn điện tử có HQ ở Hàn Quốc, nhà máy ở Bắc Ninh"); KHÔNG bịa quy trình/hệ thống nội bộ thật của Samsung hay công ty có thật.
- **Kiến thức phải ĐÚNG**; không bịa API/flag/CVE. Không chắc thì viết ít lại nhưng đúng. Viết bằng lời của bạn.
- KHÔNG chạy trình duyệt/smoke (AGENTS.md luật 9).

## Nghiệm thu
- `node scripts/build-light-index.js` rồi `node scripts/validate.js` → không có lỗi nào thuộc file của bạn.
- Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi các id đã thêm.

## Notes

- Đã thêm 3 bài vào `js/data/algo.js` (+499 dòng, thuần thêm, không sửa bài cũ; id nối tiếp sau algo-171):
  - `algo-172` "Xe AGV chạy theo lệnh trong nhà máy" — medium, pattern Simulation: lưới có S/G/#/../băng chuyền, 6 luật xử lý từng lệnh (hết pin dừng, bị chặn không tốn pin, băng chuyền đẩy đúng 1 ô miễn phí kể cả khi pin vừa về 0, giao hàng dừng ngay), ví dụ chạy tay từng bước, trả `[hang, cot, pinConLai, giaoDuoc]`. 8 test case gồm biên.
  - `algo-173` "Đường ngắn nhất tới trạm đích có trạm sạc pin" — medium, pattern BFS: trạng thái (hang, cot, pin), trạm sạc P hồi pin đầy, visited theo cả pin; solution giải thích vì sao đánh dấu đã thăm theo ô là sai + gợi ý tự cài queue bằng mảng vòng. 8 test case gồm biên (pin vừa đủ/thiếu 1, sạc không vô hạn).
  - `algo-174` "Phân công việc cho các máy trong xưởng" — hard, pattern Backtracking: N việc cho M máy với ma trận xung đột, makespan tối thiểu, cắt nhánh bằng cận trên/cận dưới + sắp xếp giảm dần + đối xứng máy trống (cảnh báo không cắt trùng tải khi có xung đột). 8 test case gồm không phân được (-1), 1 máy, 0 việc.
- Mỗi bài đủ `prompt` (tiếng Việt có dấu, bối cảnh tập đoàn điện tử HQ Hàn Quốc/nhà máy Bắc Ninh hư cấu), `hints`, `solution` (### Ý tưởng + ~~~java + bảng lỗi hay gặp/bẫy + ### Lưu ý khi phỏng vấn + Senior tip), `starter`, `tests` (≥5 case, PASS/FAIL/RESULT), `complexity`, `follow`.
- Kiểm chứng: `node --check js/data/algo.js` OK; `node scripts/test-algos.js algo-172|173|174` → cả 3 bài 8/8 PASS ("Harness OK").
- Validate: chạy trực tiếp trong worktree bị chặn bởi `js/data/q-java.js` lỗi cú pháp ở dòng 18022 (bản HEAD vẫn đúng cú pháp — đây là nội dung đang làm dở của agent khác, không thuộc task này; lỗi này cũng kéo theo loạt lỗi "related không tồn tại" do câu hỏi core không nạp được). Đã kiểm chứng thay thế trong thư mục tạm (toàn bộ worktree, riêng q-java.js lấy bản HEAD): `node scripts/build-light-index.js` chạy thành công, `node scripts/validate.js` **không có lỗi nào thuộc algo.js** (lỗi còn lại chỉ ở lessons-jvm.js/q-banking.js của task khác). Cần chạy lại `build-light-index.js` trong worktree thật sau khi q-java.js được sửa xong.

Reviewed-by: verify-only (code/UI task)
