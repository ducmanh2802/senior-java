# T3051 — 4 câu phỏng vấn behavioral/lead: AI ép năng suất, phẳng hoá tổ chức, layoff tuổi 35+

Status: DONE
Agent: kilo
Owns: `js/data/q-soft.js`

Bối cảnh (thị trường 2026): lãnh đạo ép "dùng AI để nhanh hơn 30%" mà không có chiến lược; các công ty phẳng hoá tổ chức, cắt lớp quản lý tuyến đầu, yêu cầu Engineering Manager quay lại viết code cùng AI; người 40+ bị xem là "chi phí cao". Interviewer Senior/Lead ngày càng hỏi các câu này.

Thêm **4 câu** vào `js/data/q-soft.js`, topic `behavioral`, id nối tiếp `behavioral-NNN` lớn nhất (`node scripts/qtool.js list js/data/q-soft.js`); đọc danh sách để **không trùng ý**:
1. (lead) "Sếp yêu cầu team tăng tốc 30% nhờ AI trong quý này, backlog giữ nguyên. Bạn phản hồi thế nào?" — đo baseline (DORA metrics, cycle time), pilot có phạm vi, chi phí học việc, đồng ý/đàm phán bằng số liệu thay vì "che chắn" im lặng; quản lý cấp trên (managing up) để không trở thành người cản trở.
2. (senior) "Bạn dùng AI coding assistant trong công việc thế nào và đo hiệu quả ra sao?" — chỗ AI giúp thật (boilerplate, test, migration, đọc code lạ), chỗ nguy hiểm (bảo mật, logic nghiệp vụ, review), guardrail (review bắt buộc, test, không đưa secret), số liệu cụ thể.
3. (lead) "Công ty phẳng hoá, EM phải code lại 50%. Bạn cân bằng hands-on và quản lý người thế nào?" — giữ kỹ năng kỹ thuật, chọn việc code không nằm trên critical path, ủy quyền, 1-1.
4. (senior) "Bạn 38–45 tuổi, vì sao công ty nên tuyển bạn thay vì 2 bạn trẻ + AI?" — giá trị kinh nghiệm: judgment, sự cố production, thiết kế chịu tải, mentoring, giảm rủi ro; chứng minh bằng ví dụ có số liệu; tránh giọng phòng thủ.

Mỗi câu theo AGENTS.md mục 6 (STAR có số liệu thay cho code; `### Ví dụ đời thực`, `### Trả lời mẫu khi phỏng vấn` 150–220 từ, bảng "câu trả lời yếu → mạnh", `> Senior tip:`; `follow` 2–3 câu). Không bịa thống kê thị trường; nếu nêu số liệu thì là ví dụ giả định ghi rõ.

## Luật
- Đọc AGENTS.md (mục 4–6). **Tiếng Việt có dấu đầy đủ**. Chỉ THÊM vào `js/data/q-soft.js` (qtool append). Không backtick, không `${`.
- Nghiệm thu: `node --check js/data/q-soft.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → OK. KHÔNG commit.
- Xong: `Status: DONE`, Notes ghi id.

## Notes
- Đã thêm 4 câu vào `js/data/q-soft.js` (topic `behavioral`), id nối tiếp max cũ là behavioral-092:
  - `behavioral-093` (lead) — Sếp ép tăng tốc 30% nhờ AI, backlog giữ nguyên: đo baseline (DORA, cycle time), pilot hẹp, chi phí học việc, đàm phán bằng số liệu, managing up.
  - `behavioral-094` (senior) — Dùng AI coding assistant & đo hiệu quả: chỗ AI giúp (boilerplate, test, migration, đọc code lạ), chỗ nguy hiểm (nghiệp vụ, bảo mật, concurrency), guardrail (review bắt buộc, test, không dán secret), số liệu.
  - `behavioral-095` (lead) — Công ty phẳng hoá, EM code lại 50%: chọn việc ngoài critical path, ủy quyền kèm quyền quyết định, 1-1, không thành nút thắt cổ chai.
  - `behavioral-096` (senior) — 38–45 tuổi vs 2 bạn trẻ + AI: judgment từ sự cố thật, thiết kế chịu tải, mentoring, giảm rủi ro production; ví dụ có số liệu (ghi rõ giả định), tránh giọng phòng thủ.
- Mỗi câu theo AGENTS.md mục 6: mở đầu **Tóm tắt:**, giải thích thuật ngữ lần đầu, mục `###`, bảng "câu trả lời yếu → mạnh", `### Ví dụ đời thực` có số liệu (ghi rõ là ví dụ giả định, không bịa thống kê thị trường), `### Trả lời mẫu khi phỏng vấn` 150–220 từ, kết `> Senior tip:`, `follow` 3 câu. Không backtick, không `${`.
- Nghiệm thu: `node --check js/data/q-soft.js` OK; `node scripts/qtool.js check js/data/q-soft.js` OK; `node scripts/build-light-index.js` OK; `node scripts/validate.js` → OK — không có lỗi. KHÔNG commit.
- Lưu ý: lúc chạy, `js/data/q-java.js` (file của task khác) tạm thời bị lỗi cú pháp do agent khác đang sửa dở; sau đó file đó được sửa xong nên validate toàn repo OK. Không tự sửa file không thuộc quyền sở hữu.
Reviewed-by: kilo (T3051R)
