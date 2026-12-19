# T4095R — Fact-check nội dung mới của T4095

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T4095 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 10 id mới của T4095 trong `js/data/q-scenario.js` (đối chiếu `git diff HEAD`): thay đổi chỉ là 10 paragraph
`### Trả lời mẫu khi phỏng vấn` của scenario-081..090, không có thay đổi khác trong file.

| Id | Đã kiểm | Kết quả |
|---|---|---|
| scenario-081 | kỹ thuật blameless/lock_timeout/CREATE INDEX; markup; ngoại văn; 179 từ | không lỗi |
| scenario-082 | ADR/disagree and commit/quyết định khó đảo ngược; markup; 152 từ | không lỗi |
| scenario-083 | số liệu velocity/MoSCoW/định luật Brooks/feature flag; markup; 150 từ | không lỗi |
| scenario-084 | onboarding/characterization test/C4/shadow on-call; markup; 167 từ | không lỗi |
| scenario-085 | tách PR/review theo rủi ro/feature flag/rollback; markup; 164 từ | không lỗi |
| scenario-086 | bus factor/knowledge transfer/runbook/staging; markup; 172 từ | không lỗi |
| scenario-087 | ConcurrentHashMap check-then-act/LongAdder/merge; markup; 153 từ | không lỗi |
| scenario-088 | @Transactional + HTTP/outbox/idempotency/rollback mặc định; markup; 156 từ | không lỗi |
| scenario-089 | rò rỉ FD/nuốt exception/readAllBytes/timeout/try-with-resources; markup; 154 từ | không lỗi |
| scenario-090 | equals/hashCode contract/key mutable/record; markup; 174 từ | không lỗi |

Không có lỗi kỹ thuật, markup (không backtick/`${`/~~~ hở), hay chữ Trung/Nhật/Hàn/Thai/Arabic trong nội dung mới.
Không cần sửa `js/data/q-scenario.js`.

`node --check js/data/q-scenario.js` → OK.
`node scripts/validate.js` → OK — không có lỗi. (Có warning có sẵn không lỗi: 75 bài học chưa nằm trong PATH,
2 area assess thiếu câu lead, và related-index/search-index cũ so với dữ liệu khác — không thuộc file tôi sở hữu;
không sửa theo luật chỉ sửa file own.)
`node scripts/check-owned.js tasks/T4095R-review.md` → check-owned: OK
