# T4574 — 10 câu trắc nghiệm (core) vào quiz-java.js

Status: DONE
Agent: claude
Reviewed-by: claude (adversarial review)
Owns: `js/data/quiz-java.js`
After: T4227

Thêm **10 câu trắc nghiệm** vào `js/data/quiz-java.js` (topic `core`; id `qz-core-NNN` nối tiếp số lớn nhất của topic trong mọi file quiz: `grep -ho "qz-core-[0-9]*" js/data/quiz*.js | sort -V | tail -1`).

Chủ đề: equals/hashCode contract, String immutability, autoboxing và Integer cache (== giữa Integer), checked/unchecked exception, try-with-resources, generics erasure và PECS, final/static, pass-by-value. Chỉ hỏi kiến thức chắc chắn đúng; khác với các câu qz-core đã có.

> Vòng 13 của chủ đề này: các ý trên có thể đã được viết ở vòng trước — đọc file và chọn góc **chưa có** (tình huống khác, mức sâu hơn, lỗi production khác).

> **Đã bão hoà, KHÔNG viết thêm câu về:** circuit breaker, idempotency key (cơ bản), Semaphore, structured concurrency, Redis distributed lock, token bucket rate limit (ở mức giải thích; riêng bài live-coding cài đặt thì được), cache stampede, phân trang keyset/OFFSET, bật virtual threads (spring.threads.virtual.enabled, pinning cơ bản), 4 golden signals. Nếu ý được giao trùng các chủ đề này, chọn góc khác hẳn và ghi vào Notes.

Theo AGENTS.md mục "Câu trắc nghiệm": dạng tình huống/đoạn code thật, không hỏi định nghĩa suông; khoảng 1/4 là `multi: true` (Chọn 2); đáp án đúng rải đều vị trí; `explain` giải thích vì sao đúng **và vì sao từng phương án sai** là sai.

## Luật
- Đọc AGENTS.md trước (mục 4–6 và mục liên quan bên dưới).
- **BẮT BUỘC viết tiếng Việt CÓ DẤU đầy đủ** (Tóm tắt, không, nguyên nhân…). Nội dung không dấu sẽ bị trả lại.
- **Chỉ THÊM** vào file sở hữu (qtool append hoặc chèn trước dòng `);` cuối file); không sửa mục đã có, không sửa file khác. Đếm id trước/sau để chắc không làm mất mục của người khác.
- Không backtick, không `${` trong nội dung template literal.
- **Kiến thức phải ĐÚNG**: Java 17/21, Spring Boot 3.x và 4.x (ghi rõ phiên bản khi khác nhau), Hibernate 6/7, PostgreSQL 15+, HikariCP, Kafka 3.x, AWS hiện hành, JDK tools (jstack, jcmd, JFR, GC log JDK 17+). Không bịa flag, API, metric. Không chắc thì viết ở mức nguyên lý.
- Người đọc: dev Java ~4 năm, hổng nền tảng, chuẩn bị phỏng vấn Senior: giải thích **từ gốc, từng bước, VÌ SAO**, ví dụ cụ thể, số liệu khớp nhau.
- Nếu một ý trong chủ đề đã có trong file thì chọn góc khác gần nhất chưa có, ghi vào Notes.

## Nghiệm thu
`node --check js/data/quiz-java.js`; `node scripts/build-light-index.js`; `node scripts/validate.js` → `OK — không có lỗi.` KHÔNG commit.
Xong: sửa dòng `Status:` đầu file thành `Status: DONE`, Notes ghi id đã thêm.

## Notes

## Notes (Claude, 2026-12-24)

- Đã thêm 10 câu trắc nghiệm topic core **qz-core-085 … qz-core-094** vào `js/data/quiz-java.js` bằng `qtool append` (85 → 95 object; sau review vẫn 95). Level: 2 mid (088, 094), 6 senior, 2 lead (091, 092). 3 câu multi (Chọn 2, 5 option): 085, 089, 090. Đáp án đúng của câu một đáp án nằm ở các vị trí 0/1/2/3. Explain gọi phương án bằng nội dung (không dùng A/B/C), nên vẫn đúng khi view xáo trộn option.
- 085 (equals/hashCode): class con thêm field và dùng instanceof thì phá tính đối xứng: p.equals(q)=true, q.equals(p)=false. HashSet cho size 2 hay 1 tuỳ thứ tự add. Cách sửa: composition, getClass(), canEqual. Các câu cũ chỉ có quên hashCode, key mutable, hashCode theo thời gian.
- 086 (String immutability): biến local final là constant expression nên được intern, vì vậy a==c true, a==e false (javap: ldc "ab" so với invokedynamic makeConcatWithConstants).
- 087 (autoboxing): NPE ẩn trong toán tử ba ngôi Integer : int (JLS 15.25), kèm thông báo helpful NPE.
- 088 (autoboxing + equals): Map<Long,…>.get(int) trả null vì Integer.equals(Long) là false, javac không cảnh báo; kèm bẫy Set<Short>.remove(i - 1).
- 089 (checked exception): precise rethrow từ Java 7 (JLS 11.2.2) và lỗi biên dịch khi catch checked exception "never thrown" (JLS 11.2.3).
- 090 (try-with-resources): rò file descriptor khi constructor của wrapper (ObjectInputStream đọc header) ném lỗi. Cách sửa: khai báo từng resource riêng.
- 091 (generics erasure): super type token (TypeReference/ParameterizedTypeReference, attribute Signature), và lỗi LinkedHashMap khi gọi readValue(json, List.class).
- 092 (PECS): <T extends Comparable<? super T>>, giống chữ ký Collections.max; LocalDate là Comparable<ChronoLocalDate>.
- 093 (final/static): javac chép thẳng hằng static final compile-time vào bytecode của client (JLS 13.1, 13.4.9). Chỉ thay jar thư viện thì client vẫn thấy giá trị cũ, và class thư viện không bị khởi tạo.
- 094 (pass-by-value): record chỉ bất biến nông; cách sửa là List.copyOf trong compact constructor.
- Không đụng các chủ đề đã bão hoà trong danh sách của task.

**Review đối kháng (Claude):**
- Đã tự chép code của cả 10 câu ra thư mục tạm, biên dịch và chạy bằng JDK 17.0.12 (javac/java/javap). Mọi kết quả khớp answer và explain, gồm: output true false và size HashSet 2/1 (085); ldc "ab" (086); nguyên văn thông báo NPE và chuỗi lệnh get → checkcast → intValue → valueOf (087); null/true, remove không xoá, Set<Short> size 100, -Xlint:all không cảnh báo (088); NoSuchFileException, "never thrown", "unreported exception Exception" (089); close() không được gọi ở bản gốc nhưng có ở bản sửa, lỗi cannot find symbol khi gọi in.close() trong finally (090); java.util.List<java.lang.String>, Signature trong javap -v, ClassCastException khi không có lớp con (091); nguyên văn lỗi "incompatible equality constraints TaiKhoan,TaiKhoanVip", lỗi với List<LocalDate>, chữ ký trong src.zip (092); iconst_3, khối static không chạy, 3 kiểu field đọc lúc chạy (093); [bút, vở], contains=false, UOE, NPE với phần tử null, so sánh record chứa mảng (094).
- Sửa 090: explain cũ nói tiến trình chạm "soft limit thường là 1024". Thực tế HotSpot trên Linux nâng soft limit lên bằng hard limit lúc khởi động (-XX:+MaxFDLimit, mặc định bật; đã đối chiếu os_linux.cpp của jdk17u). Explain giờ nói giới hạn là hard limit (ulimit -Hn), ví dụ 4096 thì khoảng 5 giờ là cạn; câu hỏi đổi "Khoảng một tiếng sau" thành "Vài giờ sau" cho khớp mức rò 720 fd/giờ.
- Sửa lộ đáp án: ở 085, 089, 090 hai option đúng đúng là hai option ngắn nhất; ở 087 option đúng ngắn hơn hẳn. Đã thêm vế giải thích ngắn cho option đúng (085[1], 085[3], 089[0], 089[3], 090[2], 087[3]) và cập nhật dòng đầu explain của 087, 089. Giờ độ dài các option đã cân nhau.
- Không thấy câu nào có 2 đáp án cùng đúng. Không trùng ý với qz-core-001…084 hay các file quiz khác. Markup ~~~ đóng mở đủ. Tên inspection IntelliJ "Suspicious collection method call" đúng với Inspectopedia.

**Reviewer đối kháng đã sửa 2 lỗi:**
- qz-core-090 (sai kỹ thuật): explain nói tiến trình chạm giới hạn ulimit -n với 'soft limit thường là 1024'. Thực tế HotSpot trên Linux nâng soft limit lên bằng hard limit ngay lúc khởi động (cờ -XX:+MaxFDLimit, mặc định true). Đã kiểm: os::init_2 trong os_linux.cpp của jdk17u gán rlim_cur = rlim_max rồi gọi setrlimit(RLIMIT_NOFILE); java -XX:+PrintFlagsFinal in MaxFDLimit = true {default}. Đã sửa explain: giới hạn là hard limit (ulimit -Hn), ví dụ 4096 thì khoảng 5 giờ là cạn. Sửa luôn tiền đề trong q từ 'Khoảng một tiếng sau' thành 'Vài giờ sau' để khớp với mức rò 720 fd/giờ.
- Lộ đáp án (option đúng lại ngắn hơn hẳn): ở cả 3 câu multi 085/089/090, hai option đúng đúng là hai option ngắn nhất, nên cứ chọn 2 cái ngắn nhất là trúng. Ở 087, option đúng ngắn hơn hẳn (50 so với 62–70 ký tự) và là option duy nhất không có vế 'vì'. Đã thêm vế giải thích ngắn cho các option đúng: 085 options[1] 72→87 và [3] 74→91; 089 options[0] 75→94 và [3] 67→92; 090 options[2] 89→108; 087 options[3] 50→70. Dòng đầu explain của 087 và 089 được cập nhật cho khớp. Giờ độ dài các option đã cân nhau.

**Còn mở / đề xuất:**
Còn 2 cảnh báo: validate.js báo js/data/search-index.js và js/data/related-index.js đã cũ. Đây chỉ là cảnh báo, không phải lỗi, và hai file này không thuộc task; integrator chạy node scripts/build-search-index.js và node scripts/build-related-index.js khi tích hợp. js/data/index-light.js được build-light-index.js sinh lại, nên diff của nó có cả các mục đang làm dở của agent khác (spring, lesson, lab-sql). Không có lỗi nào còn chưa sửa.

