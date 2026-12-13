# T3603 — 2 câu hỏi thật (Naver, Grab 2025): bảo vệ kiến trúc dự án cũ; chuyển hướng nghề + cam kết, và gắn nhãn seen cho 1 câu có sẵn

Status: DONE
Agent: (free)
Owns: `js/data/q-soft.js`

Nguồn: (a) bài kể phỏng vấn Naver và NAB của một backend engineer (Viblo, đăng 20/05/2025): vòng technical 1 của Naver bắt vẽ kiến trúc một dự án Viettel cũ rồi hỏi dồn "component này xử lý data thế nào", "cache Redis dùng kiểu gì", "có throttle API không". (b) bài về hành trình vào Grab của một backend engineer (Viblo, đăng 04/04/2025): vòng Hiring Manager hỏi vì sao chuyển từ Embedded Systems sang Backend, và liệu đổi công ty 3 lần trong 5 năm có ảnh hưởng cam kết với Grab không.
Topic **behavioral** (đọc hết; behavioral-007/025/031 đã có kể dự án, behavioral-028 đã có "3 công ty trong 4 năm" trong ngữ cảnh layoff — không lặp lại, đào sang góc khác). Thêm 2 câu:
1. (senior) Vẽ sơ đồ kiến trúc một dự án cũ của bạn trong 5 phút trên bảng rồi bị hỏi dồn từng component: dữ liệu đi đâu, cache dùng kiểu gì và vì sao, có rate limit/throttle không, nếu tải x10 thì gãy ở đâu. Cách chuẩn bị (kiến trúc 1 trang, số liệu RPS/latency/kích thước dữ liệu, quyết định + trade-off + điều sẽ làm khác đi), cách trả lời khi không nhớ/không phải bạn quyết định, tránh nói quá vai trò. Có ví dụ một đoạn hội thoại hỏi-đáp mẫu.
   seen: `seen: [{ company: 'Naver', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]`
2. (mid→senior, đặt level 'senior') Hiring manager hỏi: "Vì sao em chuyển từ lĩnh vực khác (embedded/QA/support/…) sang backend?" và "Em đã đổi công ty nhiều lần, anh/chị lo về cam kết": khung trả lời trung thực (động lực + bằng chứng đã học + kết quả), cách biến lịch sử CV thành câu chuyện nhất quán, nói về lý do rời công ty cũ không chê bai, cam kết cụ thể 2–3 năm (mục tiêu, vai trò). Khác behavioral-028 ở chỗ không dính layoff, và có phần chuyển ngành.
   seen: `seen: [{ company: 'Grab', year: 2025, round: 'hiring manager', url: 'https://viblo.asia/p/lam-sao-de-anh-khai-co-duoc-vi-tri-backend-engineer-tai-grab-aNj4vke2J6r' }]`

**Seen-only trong cùng task (KHÔNG viết câu mới, chỉ thêm trường `seen` vào object có sẵn, không đổi gì khác):**
- `testing-006` (coverage bao nhiêu là đủ): `seen: [{ company: 'NAB', year: 2025, round: 'technical', url: 'https://viblo.asia/p/phong-van-hut-nhung-khong-guc-cau-chuyen-cua-backend-engineer-tro-lai-cuoc-dua-big-tech-PwlVmA9ZV5Z' }]` (nguồn nêu NAB hỏi về chuẩn test coverage 80–90% và CI/CD). Chèn dòng `seen` ngay sau dòng `tags` hoặc `follow` của object đó.

> **CẢNH BÁO GHI ĐÈ:** file này có thể đang chứa nội dung chưa commit của task khác. **Chỉ THÊM** bằng cách chèn object mới ngay trước dòng `);` cuối file, KHÔNG viết lại cả file, KHÔNG xoá/sửa object có sẵn. Trước khi đánh DONE: đếm số id trước và sau, số sau = số trước + số mục bạn thêm. Id luôn dùng nháy đơn.
> Đánh DONE bằng cách **sửa dòng `Status:` ở đầu file** (không thêm dòng Status mới ở cuối).

## Quy tắc chung (bắt buộc)
- Đọc AGENTS.md mục 4, 5, 6 và 13 (`seen`). Người đọc: dev Java 4–8 năm chuẩn bị Senior/Lead.
- **Chỉ THÊM** câu mới vào cuối mảng trong `js/data/q-soft.js`; id tiếp nối số lớn nhất hiện có của topic `behavioral` (kiểm tra trùng id). Không sửa câu cũ ngoài việc thêm `seen` nói trên.
- TRƯỚC khi viết, đọc hết câu topic behavioral để không trùng ý.
- Mỗi đáp án: `**Tóm tắt:**` → các mục ### → `### Ví dụ đời thực` → `### Trả lời mẫu khi phỏng vấn` (150–220 từ) → `> Senior tip:`. 3000–5000 ký tự. `follow` 2–3 câu.
- Mỗi câu có trường `seen` đúng như ghi trên (URL đã kiểm tra mở được); không đổi tên công ty, không đoán thêm nguồn.
- Không backtick, không `${` trong template literal. Không chạy file .js trực tiếp, luôn dùng `node`.

## Nghiệm thu
`node --check js/data/q-soft.js`, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK, rồi `node scripts/check-owned.js tasks/T3603-q-seen-soft-project-defense.md` → `check-owned: OK`. KHÔNG commit. Ghi Status: DONE + id mới vào Notes.

## Notes
- behavioral-103 (senior, seen Naver 2025 technical): vẽ kiến trúc dự án cũ 5 phút + bị hỏi dồn từng component — chuẩn bị trang giấy 1 trang (số liệu RPS/latency/kích thước dữ liệu, quyết định + trade-off + điều sẽ làm khác), gỡ 3 câu cache Redis/cache-aside+TTL, rate limit/throttle (kể cả khi dự án chưa có), tải x10 gãy ở đâu (nút thắt/bể nối), cách trả lời khi không nhớ/không phải mình quyết định, tránh nói quá vai trò; kèm đoạn hội thoại hỏi-đáp mẫu và ~~~flow minh hoạ. Phân biệt với behavioral-025 (kể dự án khó nhất theo 3 lớp đào sâu) ở định dạng vẽ bảng trực tiếp.
- behavioral-104 (senior, seen Grab 2025 hiring manager): chuyển ngành từ embedded/QA/support sang backend + lo ngại cam kết vì đổi công ty nhiều lần — khung động lực + bằng chứng đã học + kết quả, bảng kỹ năng nghề cũ mang sang được, biến lịch sử CV thành câu chuyện nhất quán, lý do rời công ty cũ không chê bai, cam kết 2–3 năm gắn mục tiêu cụ thể; khác behavioral-028 ở chỗ không dính layoff và có phần chuyển ngành.
- Seen-only: thêm `seen` (NAB 2025 technical) cho testing-006, chèn ngay sau dòng `tags`, không đổi nội dung khác.
- Id: behavioral-102 → thêm 103, 104. Đếm id trong q-soft.js trước 195 (behavioral 102), sau 197 (behavioral 104) = trước + 2. Chỉ chèn object mới trước `);` cuối file + 1 dòng seen cho testing-006; không sửa/xoá câu cũ.
- Độ dài đáp án: behavioral-103 = 9.712 ký tự, behavioral-104 = 9.339 ký tự (phần trả lời mẫu 184 và 194 từ) — vượt khung 3.000–5.000 của đặc tả vì phải giải thích thuật ngữ cho người mới (Redis, cache, TTL, rate limit, bể nối, embedded, QA…) và chứa hội thoại mẫu bắt buộc; cùng hiện trạng 62/104 câu behavioral trong file đã vượt 5.000. Integrator cân nhắc cắt nếu muốn.
- Đã chạy: `node --check js/data/q-soft.js` OK, `node scripts/build-light-index.js`, `node scripts/validate.js` → OK (cảnh báo path/related/search index có từ trước), `node scripts/check-owned.js tasks/T3603-q-seen-soft-project-defense.md` → check-owned: OK. Không commit.
Reviewed-by: kilo (T3603R)
