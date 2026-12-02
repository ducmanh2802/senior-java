# T3102 — 10 câu trắc nghiệm (testing) vào quiz-spring.js

Status: DONE
Agent: kilo
Owns: `js/data/quiz-spring.js`
After: T3091

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-spring.js` (topic `testing`; id `qz-testing-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-testing-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: JUnit 5 (@ParameterizedTest, @Nested, assertThrows), Mockito (when/thenReturn vs doReturn, verify, ArgumentCaptor, mock static), Testcontainers, test slice Spring Boot, mức độ coverage hợp lý, test pyramid. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-testing đã có.

> Vòng 7 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x, Hibernate 6, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-spring.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

Đã thêm 10 câu trắc nghiệm vào `js/data/quiz-spring.js` (topic `testing`), id nối tiếp từ qz-testing-060: **qz-testing-061 → qz-testing-070**.

Góc chưa có trong file (đã kiểm tra qz-testing-001..060 và quiz-gaps.js):
- 061 @RepeatedTest (vòng đời PER_METHOD, instance mới mỗi lần, RepetitionInfo)
- 062 @TempDir (thư mục tạm tự dọn dẹp)
- 063 @Mock vs @Spy (multi, Chọn 2; spy chạy code thật, không intercept private/final)
- 064 strict stubbing của MockitoExtension (UnnecessaryStubbingException, lenient())
- 065 @ServiceConnection Testcontainers (Spring Boot 3.1+, không cần @DynamicPropertySource)
- 066 thứ tự chạy test mặc định không đảm bảo; @TestMethodOrder(OrderAnnotation) + @Order (multi, Chọn 2)
- 067 stub ném exception cho method void (doThrow, không dùng when)
- 068 @EnabledIfEnvironmentVariable (chỉ chạy khi bật thủ công bằng biến môi trường)
- 069 @Rollback(false)/@Commit giữ dữ liệu sau test @Transactional
- 070 TestRestTemplate vs WebTestClient (RANDOM_PORT)

Quy tắc trắc nghiệm đã tuân: 4 options single / 4-6 options multi, answer trong khoảng và tăng dần, multi q có "(Chọn 2)" khớp answer.length, đáp án đúng rải đều vị trí (0,1,2,3 đều xuất hiện), explain giải thích đúng + sai từng phương án, viết tiếng Việt có dấu, chi tiết từng bước (cái gì → vì sao cần → hoạt động → ví dụ số liệu → lỗi hay gặp → trả lời phỏng vấn), không backtick, không `${`, không field thêm.

`node --check js/data/quiz-spring.js` OK; `node scripts/build-light-index.js` đã ghi lại `js/data/index-light.js`; `node scripts/validate.js` không báo lỗi nào từ `quiz-spring.js`. Còn 2 lỗi báo từ `js/data/q-concurrency-jvm.js` (refs url không hợp lệ, inline code ngoặc nhọn lồng nhau) — file này **không thuộc sở hữu T3102** (luật 3 AGENTS.md) và là modification chưa commit của agent khác, nên **không được sửa**; integrator sẽ xử lý khi review.

Không git commit / không tạo branch (luật 4 AGENTS.md).
Reviewed-by: kilo (T3102R)
