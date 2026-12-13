# T3476R — Fact-check nội dung mới của T3476

Status: DONE
Agent: opencode
Owns: `js/data/q-scenario.js`

Đọc AGENTS.md mục 4–6 (và 10/12 nếu là lab/bài học). Nội dung MỚI của task T3476 (xem `git diff HEAD -- <file>`) do model free viết, CHƯA review.
Sửa trực tiếp mọi lỗi kỹ thuật (API/flag bịa, mặc định sai, cơ chế nói ngược, số liệu vô căn cứ), lỗi markup, chữ nước ngoài lẫn vào.
CHỈ cần kiến thức ĐÚNG: không chỉnh văn phong, độ dài, bố cục hay thêm nội dung. Không có lỗi kiến thức thì ghi Notes "không có lỗi" và xong ngay.
Chuẩn: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15, Kafka 3.x. Không sửa nội dung đã có ở HEAD. Không thêm/xoá mục.
Bài học: chạy thêm node scripts/test-lessons.js tới khi pass.

## Nghiệm thu
node scripts/validate.js → OK. Ghi vào Notes các lỗi đã sửa theo từng id.

## Notes

Fact-check 6 câu mới scenario-213..218 (đối chiếu JEP 400, git-svn docs, Apache Struts/commons-collections/reload4j, OWASP Dependency-Check). Đã sửa 3 lỗi kỹ thuật:

- `scenario-214`: (1) câu "JVM mặc định dùng UTF-8 cho mọi thứ" quá rộng/sai — JEP 400 chỉ đặt UTF-8 làm charset mặc định cho các API dùng charset mặc định (System.out/Console vẫn theo native encoding); đã đổi thành "dùng UTF-8 làm charset mặc định". (2) Pitfall nêu `String.format` "đường vòng qua charset mặc định" là sai cơ chế (`String.format` dùng locale mặc định, không dùng charset mặc định) — đã bỏ cụm này.
- `scenario-218`: mục kiểm chứng nói thiếu author trong authors-file thì `git log` hiện tài khoản lạ dạng unknown và phải clone lại — sai cơ chế: theo git-svn docs, gặp committer chưa có trong file thì `git svn` abort tại revision đó; bổ sung ánh xạ rồi chạy lại lệnh cũ sẽ tiếp tục từ chỗ dừng, không cần clone lại từ đầu. Đã sửa theo đúng cơ chế này.

Các điểm đã kiểm và ĐÚNG, không sửa: EUC-KR 2.350 vs MS949 11.172 âm tiết + ví dụ byte của "ga"; `-Dfile.encoding=COMPAT`/`native.encoding` (JEP 400); Struts 1 EOL 2013 (bản cuối 1.3.10 năm 2008), S2-045/CVE-2017-5638 vá ở 2.5.10.1/2.3.32, tắt upload bằng `struts.multipart.enabled=false`; iBatis/MyBatis `#{} vs ${}` và mẫu ROWNUM hai lớp, cột ALL_SOURCE/ALL_DEPENDENCIES; reload4j vá CVE-2019-17571 (từ 1.2.18.0), Log4Shell chỉ ảnh hưởng 2.x, commons-collections 3.2.2 vá CVE-2015-7501, điều kiện + bản vá Spring4Shell (5.3.18+/5.2.20+) và mẫu `setDisallowedFields`, lệnh OWASP Dependency-Check `-Dformat=ALL` (user property `format` hợp lệ); `git svn clone --stdlayout --authors-file`, refs `origin/trunk`/`origin/tags/...`.

Kiểm chứng: `node --check js/data/q-scenario.js` OK. `node scripts/validate.js` (chạy 2 lần) hiện chưa in OK toàn cục do lỗi WIP ở file của agent khác trong worktree chung (cú pháp `q-java.js`, `labs-incident.js`, thiếu reference ở `lessons-jvm.js`, `index-light.js` cũ...) — grep toàn bộ output validate: không có lỗi nào thuộc `q-scenario.js` hay `scenario-213..218`. Integrator chạy lại `build-light-index.js` + `validate.js` sau khi các file kia xong.
