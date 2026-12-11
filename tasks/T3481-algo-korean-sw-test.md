# T3481 — 3 bài thuật toán kiểu "SW competency test" (mô phỏng, BFS trạng thái, backtracking) vào algo.js

Status: TODO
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

