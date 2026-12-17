# T3983 — Công ty: Tập đoàn Viettel (khối phần mềm) — quy trình phỏng vấn có nguồn

Status: DONE
Agent: kilo
Owns: `js/data/companies.js`

THÊM 1 mục mới id 'viettel-software' (không sửa mục viettel-tech-center có sẵn), cùng schema các mục khác trong file.
Chỉ ghi điều có nguồn (ghi nguồn trong detail như các mục khác). Nguồn đã tìm được (đọc lại bằng tìm kiếm; trang nào 403 thì dựa vào snippet và ghi rõ 'theo review'):
- Glassdoor Viettel Software Engineer: https://www.glassdoor.co.in/Interview/Viettel-Software-Engineer-Interview-Questions-EI_IE298086.0,7_KO8,25.htm — lọc CV → test tập trung 3 phần (IQ, TOEIC, lập trình cơ bản) → phỏng vấn kỹ thuật hỏi hệ điều hành, mạng, Java core, Spring Boot → phỏng vấn lãnh đạo + HR. Thời gian 2–4 tháng.
- Glassdoor Viettel: https://www.glassdoor.ca/Interview/Viettel-Interview-Questions-E6576023.htm — bài logic toán, lý thuyết mã hoá, TOEIC 100 câu, vòng cuối với CTO.
- Voz test IQ Viettel: https://voz.vn/t/test-iq-viettel.250534/
Câu hỏi/seeds: chỉ chọn câu CÓ SẴN trong ngân hàng (core, concurrency, spring, osnet, sql) theo chủ đề trên. Thêm phần mẹo: ôn TOEIC/IQ, hỏi sâu theo CV, thời gian tuyển dài. Không bịa câu hỏi 'đã gặp'.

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
Added company entry `viettel-software` (Tập đoàn Viettel - khối phần mềm) with sources from Glassdoor and Voz. References existing question IDs from core, concurrency, jvm, spring, db, osnet topics. Includes tips for TOEIC/IQ prep, deep CV questions, long hiring timeline.Reviewed-by: verify-only (code/UI task)
