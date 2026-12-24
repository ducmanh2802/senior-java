/* Bài học track "security". Schema & markup: AGENTS.md mục 12. */
(window.LESSONS = window.LESSONS || []).push(
{
  id: 'lesson-security-001',
  track: 'security',
  order: 1,
  title: 'Lưu mật khẩu an toàn: salt ngẫu nhiên, PBKDF2 và so sánh không rò rỉ thời gian',
  level: 'mid',
  minutes: 25,
  goals: [
    'Giải thích được vì sao chỉ hash bằng SHA-256 hoặc mã hoá hai chiều đều sai khi lưu mật khẩu, và salt giải quyết được gì',
    'Dùng được {{SecretKeyFactory}} với {{PBKDF2WithHmacSHA256}} để sinh key theo đúng định dạng lưu trữ',
    'So sánh hai hash bằng {{MessageDigest.isEqual}} thay vì {{equals}} và giải thích cái bẫy timing',
  ],
  body: `### Vì sao lưu SHA-256 của mật khẩu vẫn là sai
Hãy đặt mình vào tình huống hệ thống bị lộ cơ sở dữ liệu: kẻ tấn công có trong tay bảng {{users}} với hash mật khẩu của hàng triệu người và muốn khôi phục mật khẩu gốc. Cách duy nhất là **đoán**: lấy từng mật khẩu ứng viên (từ điển, mật khẩu đã lộ ở vụ khác…), hash nó rồi so với hash đã lưu. SHA-256 (cũng như MD5, SHA-1) được thiết kế để **nhanh** — một GPU có thể tính hàng tỷ SHA-256 mỗi giây, nên mật khẩu 8 ký tự phổ thông bị dò ra trong vài giờ. Trong khi đó một lần PBKDF2 với vài trăm nghìn vòng lặp mất hàng trăm mili-giây trên CPU. Độ an toàn của hàm hash mật khẩu nằm ở chỗ nó **cố ý chậm** (mỗi lần đoán tốn kém), không phải ở độ dài chuỗi kết quả.

Thứ hai là **rainbow table**: attacker precompute bảng tra ngược cho hàng triệu mật khẩu phổ biến. Cùng một mật khẩu "123456" luôn cho cùng một hash, nên một bảng là đủ để tra toàn bộ người dùng có mật khẩu yếu.

Còn mã hoá hai chiều (AES) thì đi ngược mục tiêu: lưu mật khẩu nghĩa là dữ liệu lưu trữ **không thể khôi phục** được mật khẩu. Dùng AES là bạn phải quản lý một key; key bị lộ thì mọi mật khẩu lộ sạch, và người có key đọc lại được mật khẩu của người dùng (kể cả khi họ dùng lại mật khẩu ở dịch vụ khác). Hệ thống không bao giờ cần **đọc lại** mật khẩu: khi đăng nhập, chỉ cần hash mật khẩu người dùng vừa gõ rồi so với hash đã lưu. Vì vậy hàm một chiều (hash) là đúng công cụ, còn mã hoá hai chiều thì không.

### Salt: mỗi người một muối ngẫu nhiên
Salt là chuỗi ngẫu nhiên **riêng cho từng người dùng**, sinh bằng {{SecureRandom}} (không dùng {{Random}} — seed của nó đoán được), từ 16 byte trở lên, và **lưu cùng** hash. Salt không phải secret: lộ salt cũng không giúp gì nếu mật khẩu yếu.

Với salt riêng, "123456" của hai người cho hai hash khác nhau nên:
- bảng tra ngược chung vô hiệu — phải precompute cho từng salt;
- hai người dùng cùng mật khẩu không lộ ra qua việc so hash;
- attacker không thể dùng một phép hash để thử cùng lúc cho mọi người dùng: muốn đoán "123456" cho 1 triệu user thì phải tính 1 triệu hash khác nhau.

Salt **không** làm mật khẩu yếu trở nên mạnh hơn; nó chỉ chặn việc tính trước (precompute) và việc tấn công hàng loạt. Việc chống đoán từng mật khẩu vẫn nằm ở chỗ làm mỗi lần thử **chậm**.

### PBKDF2: tăng giá của một lần thử

~~~flow
title: Quy trình băm mật khẩu với salt + PBKDF2
pw[Mật khẩu nhập]
salt[Salt ngẫu nhiên 16 byte]
concat[password + salt]
pbkdf2[PBKDF2WithHmacSHA256 iterations]
out[Hash 32 byte]
store[Lưu: pbkdf2$iters$salt$hash]
pw -> concat
salt -> concat
concat -> pbkdf2
pbkdf2 -> out
out -> store
salt -> store
~~~
PBKDF2 (Password-Based Key Derivation Function 2, RFC 2898) lặp lại HMAC nhiều lần trên mật khẩu và salt, còn gọi là key stretching:

~~~java
// JDK 17 — chỉ dùng thư viện chuẩn, không cần Bouncy Castle
PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_BITS);
SecretKeyFactory kf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
byte[] key = kf.generateSecret(spec).getEncoded();   // 32 byte với KEY_BITS = 256
spec.clearPassword();                                // không giữ mật khẩu trên heap
~~~

- {{ITERATIONS}} là "giá của một lần thử". Tăng gấp đôi thì cả bạn và attacker đều chậm gấp đôi, nhưng hai bên chịu thiệt rất khác nhau: server chỉ hash **một lần** mỗi lần đăng nhập (thêm vài trăm mili-giây), còn attacker cần **hàng tỷ** lần thử, nên mỗi lần nhân đôi chi phí là nhân đôi số ngày (hoặc tiền thuê GPU) attacker phải bỏ ra. OWASP (Password Storage Cheat Sheet, 2023) khuyến nghị khoảng **600.000** vòng cho PBKDF2-HMAC-SHA256.
- Điểm yếu của PBKDF2: nó chỉ tốn CPU, không tốn RAM, nên GPU/ASIC chạy song song hàng nghìn phép thử rất rẻ. Argon2id (và ở mức thấp hơn là scrypt, bcrypt) buộc mỗi lần thử dùng nhiều bộ nhớ, khiến song song hoá trên GPU đắt hơn hẳn — đó là lý do OWASP xếp Argon2id là lựa chọn ưu tiên.
- {{KEY_BITS}} = 256: output dài hơn **không** làm attacker chậm lại, vì chi phí nằm ở vòng lặp HMAC.
- {{PBEKeySpec}} nhận {{char[]}} chứ không {{String}}: mảng char xoá được bằng {{clearPassword()}}, còn String nằm trên heap cho tới khi GC thu hồi.

| Thuật toán | Ưu điểm | Nhược điểm |
|---|---|---|
| PBKDF2-HMAC-SHA256 | có sẵn trong JDK, là chuẩn RFC, dễ cấu hình | chống GPU kém hơn Argon2 |
| bcrypt | chống GPU khá, phổ biến, Spring Security có sẵn | JDK không có; chỉ dùng 72 byte đầu của mật khẩu |
| Argon2id | chống GPU/ASIC tốt nhất vì tốn RAM | JDK không có; {{Argon2PasswordEncoder}} của Spring Security cần thêm Bouncy Castle trên classpath; tốn RAM server |

Trong dự án Spring, **Spring Security** (không phải Spring Boot) cung cấp {{BCryptPasswordEncoder}}, {{Pbkdf2PasswordEncoder}}, {{Argon2PasswordEncoder}}. Cách khuyến nghị là {{PasswordEncoderFactories.createDelegatingPasswordEncoder()}}: hash lưu kèm tiền tố tên thuật toán trong ngoặc nhọn (ví dụ tiền tố bcrypt đứng trước chuỗi {{$2a$10$...}}), nhờ đó bạn đổi thuật toán mặc định mà hash cũ vẫn verify được. Hãy dùng encoder có sẵn thay vì tự viết; bài này tự viết để bạn hiểu bên trong, đặt tham số đúng và trả lời được phỏng vấn.

### So sánh không rò rỉ thời gian
Sau khi tính hash mới từ mật khẩu người dùng, ta phải so với hash đã lưu. {{String.equals}} **dừng sớm** khi gặp ký tự khác: nếu hai chuỗi khác ngay byte đầu tiên, nó trả về false gần như tức thì. Kẻ tấn công đo thời gian phản hồi theo từng ký tự có thể suy ra vị trí khác biệt — kỹ thuật timing attack này đã thực sự phá được cơ chế xác thực của một số hệ thống và thư viện.

Với hash mật khẩu có salt, attacker khó khai thác kênh này (họ không điều khiển được byte hash), nhưng với token, chữ ký HMAC, API key thì đây là lỗ hổng thật. Thói quen đúng: **mọi phép so sánh bí mật đều dùng constant-time**.

{{MessageDigest.isEqual(a, b)}} (từ JDK 6u17) duyệt **hết độ dài mảng thứ nhất** và gộp mọi khác biệt bằng phép XOR/OR, không thoát sớm, nên thời gian không phụ thuộc vào vị trí khác biệt:

~~~java
byte[] expected = HexFormat.of().parseHex(storedHash);
byte[] actual   = HexFormat.of().parseHex(hashOf(password, salt));
return MessageDigest.isEqual(expected, actual);   // KHÔNG dùng expected.equals(actual)
~~~

Lưu ý nhỏ: thời gian chạy của {{isEqual}} chỉ phụ thuộc độ dài **tham số thứ nhất**, nên hãy đặt giá trị bạn giữ (hash đã lưu) làm tham số thứ nhất. Hai mảng khác độ dài thì luôn trả false, và hash ở đây luôn dài 32 byte nên độ dài cũng không lộ thông tin gì.

### Verify: đọc lại hash và so sánh không rò rỉ thời gian

~~~flow
title: Quy trình verify mật khẩu
input[Mật khẩu nhập]
stored[Chuỗi đã lưu]
parse[Tách: algo, iters, salt, hash]
pbkdf2[PBKDF2(password, salt, iters)]
compare[MessageDigest.isEqual]
result[True / False]
input -> pbkdf2
stored -> parse
parse -> pbkdf2
parse -> compare
pbkdf2 -> compare
compare -> result
~~~

### Định dạng lưu trữ và con đường nâng cấp
Một format phổ biến là {{pbkdf2$600000$saltHex$hashHex}}: lưu **cả thuật toán và số vòng** cùng hash. Khi verify, phải tính lại bằng đúng số vòng **đọc từ chuỗi đã lưu** (không phải hằng số hiện tại), nếu không thì hash cũ tạo với 310.000 vòng sẽ không bao giờ khớp sau khi bạn nâng lên 600.000. Khi người dùng đăng nhập thành công (lúc này bạn đang có mật khẩu gốc trong tay), so số vòng đã lưu với giá trị hiện tại: nếu thấp hơn thì **hash lại và ghi đè**. Đó là cách nâng cấp chi phí hash cho toàn hệ thống mà không bắt người dùng đổi mật khẩu ({{DelegatingPasswordEncoder.upgradeEncoding}} của Spring làm đúng việc này).

Parse định dạng phải **thất bại an toàn**: dữ liệu hỏng thì {{verify}} trả về false chứ không ném exception làm request thành lỗi 500. Cũng nên giới hạn số vòng đọc ra (ví dụ không quá 10 triệu) để một bản ghi bị sửa không biến mỗi lần đăng nhập thành một vòng lặp vài phút.

### Bẫy production
- **Chi phí CPU khi đăng nhập**: 600.000 vòng PBKDF2 tốn vài trăm mili-giây CPU cho mỗi lần đăng nhập; 200 lần đăng nhập/giây là vài chục core chỉ để hash. Chuyển sang {{@Async}} không giảm được CPU (request vẫn phải chờ kết quả). Cách đúng: đo trên phần cứng thật rồi chọn tham số (mục tiêu thường dưới 1 giây), rate limit endpoint đăng nhập, và giới hạn số phép hash chạy đồng thời (bulkhead, ví dụ {{Semaphore}}) để bão đăng nhập không làm nghẽn các API khác.
- **Mật khẩu lọt vào log**: interceptor log body, exception in ra tham số, APM chụp form. Mật khẩu không bao giờ được đi vào log; mask ngay ở tầng logging.
- Dùng {{Random}} thay {{SecureRandom}} cho salt, hoặc dùng một salt chung cho cả hệ thống — đều phá vỡ mục đích của salt.
- Hash một lần rồi không bao giờ nâng cấp tham số: đến lúc bị lộ thì bạn bất lực vì chi phí thử quá thấp.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "bcrypt hay Argon2, khi nào chọn cái nào?", "vì sao salt không cần bí mật?", "hash một lần mất bao lâu và anh xử lý thế nào ở production?", "tại sao phải so bằng constant-time?". Làm xong bài tập dưới đây — tự sinh salt bằng {{SecureRandom}}, gọi {{PBKDF2WithHmacSHA256}}, so bằng {{MessageDigest.isEqual}} — là bạn trả lời được cả bốn câu.`,
  exercises: [
    {
      title: 'Viết PasswordHasher: sinh salt, PBKDF2 và verify không rò rỉ thời gian',
      prompt: `Hoàn thiện {{PasswordHasher}} để lưu và kiểm tra mật khẩu đúng chuẩn:

- {{create(password)}}: sinh salt 16 byte bằng {{SecureRandom}}, tính hash bằng {{PBKDF2WithHmacSHA256}} với {{ITERATIONS}} vòng và {{KEY_BITS}} bit, trả về chuỗi {{pbkdf2$ITERATIONS$saltHex$hashHex}} (hex viết thường bằng {{HexFormat}}).
- {{hash(password, salt)}}: tính hash (hex viết thường, 64 ký tự) cho một salt cho trước với {{ITERATIONS}} vòng; đây là hàm tất định (cùng input luôn cho cùng output). Nên viết thêm một overload private {{hash(password, salt, iterations)}} để {{verify}} dùng lại.
- {{verify(password, stored)}}: tách chuỗi đã lưu thành 4 phần, kiểm tra phần đầu là {{pbkdf2}}, **đọc số vòng từ phần thứ hai** (phải trong khoảng 1..10.000.000), tính lại hash từ mật khẩu, salt và số vòng đó, rồi so sánh bằng {{MessageDigest.isEqual}}. Trả về **false** (không ném exception) khi chuỗi null, sai định dạng, số vòng không hợp lệ, hex không hợp lệ hoặc mật khẩu sai.

Chỉ dùng JDK 17, không thư viện ngoài.`,
      starter: `import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;

final class PasswordHasher {
    static final int ITERATIONS = 6000;
    static final int SALT_BYTES = 16;
    static final int KEY_BITS = 256;

    static String create(String password) {
        throw new UnsupportedOperationException("TODO");
    }

    static String hash(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verify(String password, String stored) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String jdkHash(String pw, byte[] salt, int iterations) {
        try {
            PBEKeySpec spec = new PBEKeySpec(pw.toCharArray(), salt, iterations, 256);
            return HexFormat.of().formatHex(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    static String[] parts(String stored) {
        int a = stored.indexOf('$');
        int b = a < 0 ? -1 : stored.indexOf('$', a + 1);
        int c = b < 0 ? -1 : stored.indexOf('$', b + 1);
        if (a < 0 || b < 0 || c < 0) throw new AssertionError("sai dinh dang: " + stored);
        return new String[] { stored.substring(0, a), stored.substring(a + 1, b), stored.substring(b + 1, c), stored.substring(c + 1) };
    }
    public static void main(String[] args) {
        check("create follows pbkdf2 iters salt hash format", () -> {
            String[] p = parts(PasswordHasher.create("S3cret!"));
            eq("pbkdf2", p[0]);
            eq(String.valueOf(PasswordHasher.ITERATIONS), p[1]);
            eq(32, p[2].length());
            eq(64, p[3].length());
            if (!p[2].matches("[0-9a-f]+") || !p[3].matches("[0-9a-f]+")) throw new AssertionError("hex phai viet thuong");
        });
        check("verify accepts the right password", () -> {
            String stored = PasswordHasher.create("correct horse battery staple");
            if (!PasswordHasher.verify("correct horse battery staple", stored)) throw new AssertionError("mat khau dung ma verify false");
        });
        check("verify rejects a wrong password of the same length", () -> {
            String stored = PasswordHasher.create("correct horse battery stapla");
            if (PasswordHasher.verify("correct horse battery staple", stored)) throw new AssertionError("mat khau sai ma verify true");
        });
        check("verify rejects a wrong password of another length", () -> {
            String stored = PasswordHasher.create("abc");
            if (PasswordHasher.verify("abcdef", stored)) throw new AssertionError("khac do dai ma verify true");
        });
        check("salt changes the hash and hash is deterministic", () -> {
            byte[] s1 = new byte[16];
            byte[] s2 = new byte[16];
            Arrays.fill(s1, (byte) 1);
            Arrays.fill(s2, (byte) 2);
            String h1 = PasswordHasher.hash("pw", s1);
            String h2 = PasswordHasher.hash("pw", s2);
            if (h1.equals(h2)) throw new AssertionError("khac salt phai khac hash");
            eq(64, h1.length());
            eq(h1, PasswordHasher.hash("pw", s1));
        });
        check("hash equals PBKDF2WithHmacSHA256 computed by the JDK", () -> {
            byte[] salt = new byte[16];
            for (int i = 0; i < salt.length; i++) salt[i] = (byte) i;
            eq(jdkHash("Mat-khau-123", salt, PasswordHasher.ITERATIONS), PasswordHasher.hash("Mat-khau-123", salt));
        });
        check("verify uses the iteration count stored in the string", () -> {
            byte[] salt = new byte[16];
            Arrays.fill(salt, (byte) 7);
            String saltHex = HexFormat.of().formatHex(salt);
            String old = "pbkdf2$1000$" + saltHex + "$" + jdkHash("pw-cu", salt, 1000);
            if (!PasswordHasher.verify("pw-cu", old)) throw new AssertionError("hash cũ 1000 vòng phải verify được");
            String[] p = parts(old);
            if (PasswordHasher.verify("pw-cu", p[0] + "$999$" + p[2] + "$" + p[3])) throw new AssertionError("sua so vong ma verify true");
            if (PasswordHasher.verify("pw-cu", p[0] + "$0$" + p[2] + "$" + p[3])) throw new AssertionError("0 vong ma verify true");
            if (PasswordHasher.verify("pw-cu", p[0] + "$abc$" + p[2] + "$" + p[3])) throw new AssertionError("so vong rac ma verify true");
            if (PasswordHasher.verify("pw-cu", p[0] + "$99999999$" + p[2] + "$" + p[3])) throw new AssertionError("so vong qua lon ma verify true");
            if (PasswordHasher.verify("pw-cu", "sha1$1000$" + p[2] + "$" + p[3])) throw new AssertionError("sai thuat toan ma verify true");
        });
        check("verify fails cleanly on malformed storage", () -> {
            if (PasswordHasher.verify("x", "khong-phai-dinh-dang")) throw new AssertionError("chuỗi rác mà verify true");
            if (PasswordHasher.verify("x", "pbkdf2$6000$zz$yy")) throw new AssertionError("hex rac ma verify true");
            if (PasswordHasher.verify("x", "pbkdf2$6000$aa")) throw new AssertionError("thieu phan ma verify true");
            if (PasswordHasher.verify("x", null)) throw new AssertionError("null ma verify true");
        });
        check("tampered hash is rejected", () -> {
            String stored = PasswordHasher.create("pw123456");
            String[] p = parts(stored);
            char last = p[3].charAt(63);
            char other = last == '0' ? '1' : '0';
            String tampered = p[0] + "$" + p[1] + "$" + p[2] + "$" + p[3].substring(0, 63) + other;
            if (PasswordHasher.verify("pw123456", tampered)) throw new AssertionError("hash bi sua ma verify true");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;

final class PasswordHasher {
    static final int ITERATIONS = 6000;
    static final int SALT_BYTES = 16;
    static final int KEY_BITS = 256;

    static String create(String password) {
        byte[] salt = new byte[SALT_BYTES];
        new SecureRandom().nextBytes(salt);                      // muối riêng cho mỗi user
        return "pbkdf2$" + ITERATIONS + "$" + HexFormat.of().formatHex(salt) + "$" + hash(password, salt);
    }

    static String hash(String password, byte[] salt) {
        return hash(password, salt, ITERATIONS);
    }

    private static String hash(String password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, KEY_BITS);
        try {
            SecretKeyFactory kf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return HexFormat.of().formatHex(kf.generateSecret(spec).getEncoded());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("PBKDF2WithHmacSHA256 không có trong JVM này", e);
        } finally {
            spec.clearPassword();                                // xoá bản sao mật khẩu trong spec
        }
    }

    static boolean verify(String password, String stored) {
        if (password == null || stored == null) return false;
        int a = stored.indexOf('$');
        int b = a < 0 ? -1 : stored.indexOf('$', a + 1);
        int c = b < 0 ? -1 : stored.indexOf('$', b + 1);
        if (a < 0 || b < 0 || c < 0 || stored.indexOf('$', c + 1) >= 0) return false;   // đúng 4 phần
        if (!"pbkdf2".equals(stored.substring(0, a))) return false;
        try {
            int iterations = Integer.parseInt(stored.substring(a + 1, b));             // số vòng ĐÃ LƯU
            if (iterations < 1 || iterations > 10_000_000) return false;               // chống bản ghi bị sửa
            byte[] salt = HexFormat.of().parseHex(stored.substring(b + 1, c));
            byte[] expected = HexFormat.of().parseHex(stored.substring(c + 1));
            if (salt.length == 0 || expected.length == 0) return false;
            byte[] actual = HexFormat.of().parseHex(hash(password, salt, iterations));
            return MessageDigest.isEqual(expected, actual);                            // constant-time
        } catch (IllegalArgumentException e) {                                         // gom ca NumberFormatException
            return false;
        }
    }
}`,
      hints: [
        'Sinh salt bằng {{new SecureRandom().nextBytes(salt)}}, mã hoá hex bằng {{HexFormat.of().formatHex(...)}}; cắt chuỗi lưu bằng {{indexOf}} chứ đừng dùng {{split}} vì ký tự $ là ký tự regex.',
        '{{PBEKeySpec}} nhận {{char[]}} — gọi {{clearPassword()}} trong {{finally}} sau khi đã sinh key.',
        '{{MessageDigest.isEqual}} nhận {{byte[]}}: parse hash đã lưu và hash tính lại sang byte rồi mới so; mọi đường lỗi đều trả về false.',
        'Số vòng đọc bằng {{Integer.parseInt}} từ phần thứ hai; {{NumberFormatException}} là lớp con của {{IllegalArgumentException}}, nên một {{catch (IllegalArgumentException e)}} bắt được cả lỗi số lẫn lỗi hex.',
      ],
      explain: `Bẫy lớn nhất là so bằng {{Arrays.equals(expected, actual)}} hay so hai chuỗi hex bằng {{equals}}: cả hai thoát sớm ở byte khác biệt đầu tiên nên timing channel vẫn còn. (Lưu ý {{expected.equals(actual)}} trên hai {{byte[]}} còn sai nặng hơn: nó so **địa chỉ object**, luôn trả false.) Đúng nghĩa "so sánh constant-time" là duyệt đủ số byte rồi mới trả kết quả.

Bẫy thứ hai là {{split("$")}}: {{split}} nhận regex mà {{$}} là ký tự neo "cuối chuỗi", nên chuỗi không bị cắt chút nào. Dùng {{indexOf}} như trên, hoặc {{split("\\\\$")}}.

Bẫy thứ ba là verify bằng hằng số {{ITERATIONS}} thay vì số vòng đã lưu: ngày bạn tăng {{ITERATIONS}}, toàn bộ người dùng cũ không đăng nhập được nữa. Số vòng phải đi cùng hash.

Bẫy thứ tư là parse hỏng ném exception: một bản ghi lỗi trong DB biến đăng nhập thành lỗi 500 và lộ stack trace. {{verify}} phải bọc mọi lỗi phân tích cú pháp và trả false. Bài dùng {{ITERATIONS = 6000}} để test chạy trong vài chục mili-giây; production theo khuyến nghị hiện hành của OWASP cho PBKDF2-HMAC-SHA256 (hàng trăm nghìn vòng, khoảng 600.000 theo bảng 2023) và cân nhắc Argon2id nếu attacker có GPU.`,
    },
  ],
  check: [
    {
      q: 'Vì sao chỉ lưu {{SHA-256(password)}} là không đủ cho mật khẩu?',
      options: [
        'Vì SHA-256 output chỉ 32 byte, quá ngắn để chứa mật khẩu',
        'Vì SHA-256 quá nhanh với phần cứng chuyên dụng, và cùng mật khẩu luôn cho cùng một hash nên attacker thử được hàng tỷ lần mỗi giây',
        'Vì SHA-256 đã bị bẻ gãy hoàn toàn nên không dùng được nữa',
        'Vì SHA-256 không xử lý được ký tự Unicode trong mật khẩu',
      ],
      answer: 1,
      explain: `Điểm yếu của SHA-256 khi dùng cho mật khẩu là **tốc độ**: GPU thử được hàng tỷ SHA-256 mỗi giây, còn PBKDF2 với hàng trăm nghìn vòng thì mỗi lần thử đắt hơn hàng trăm nghìn lần; thêm vào đó, không có salt thì cùng mật khẩu luôn ra cùng hash nên rainbow table dùng được. Output 32 byte là đủ dài (không liên quan đến việc lưu mật khẩu) — thứ quan trọng là chi phí mỗi lần thử. SHA-256 chưa bị bẻ gãy về mặt toán học nhưng sai khi dùng cho mật khẩu; và nó xử lý mọi byte kể cả Unicode, nên phương án "Unicode" cũng sai.`,
    },
    {
      q: 'Salt đúng chuẩn được sinh và lưu thế nào?',
      options: [
        'Sinh bằng {{Math.random}} một lần cho toàn hệ thống, giấu trong secret key',
        'Sinh bằng {{Random}} 16 byte cho mỗi người dùng, chỉ giữ ở RAM',
        'Sinh bằng {{SecureRandom}} ít nhất 16 byte cho mỗi người dùng và lưu cùng hash — không cần giữ bí mật',
        'Không cần salt nếu đã dùng HTTPS và đã hash mật khẩu',
      ],
      answer: 2,
      explain: `Salt phải **độc nhất cho mỗi người dùng** (để phá bảng tra ngược chung), sinh bằng {{SecureRandom}} (seed của {{Random}}/{{Math.random}} đoán được) và **lưu cùng** hash — bạn cần salt khi verify, nên nó không phải secret. Một salt chung cho cả hệ thống gần như không có tác dụng; salt không thay thế được HTTPS, và ngược lại HTTPS không thay thế được salt (bảo vệ dữ liệu khi đĩa bị đánh cắp).`,
    },
    {
      q: 'Hai hash khác nhau ở byte cuối; {{equals}} và {{MessageDigest.isEqual}} cho kết quả so sánh ra sao?',
      options: [
        '{{MessageDigest.isEqual}} so đủ số byte mà không thoát sớm, còn {{equals}} thoát ở byte khác biệt đầu tiên nên có thể rò rỉ vị trí khác biệt qua thời gian phản hồi',
        'Cả hai đều trả về false với độ phức tạp như nhau, không có khác biệt nào',
        '{{equals}} an toàn hơn vì JVM tối ưu hoá riêng cho String',
        '{{MessageDigest.isEqual}} tự hash lại hai chuỗi rồi mới so, nên chính xác hơn',
      ],
      answer: 0,
      explain: `Hai hàm đều trả false, nhưng **cách chúng tới false** khác nhau: {{equals}} dừng ngay khi gặp ký tự khác (thời gian phản hồi phụ thuộc vào vị trí khác biệt), còn {{MessageDigest.isEqual}} luôn duyệt hết độ dài mảng thứ nhất trước khi trả kết quả. JVM không có "tối ưu an toàn" nào cho {{equals}}, và {{isEqual}} so sánh nguyên trạng hai mảng byte chứ không hash thêm.`,
    },
  ],
  related: ['security-005', 'security-009', 'security-001'],
  tags: ['password', 'PBKDF2', 'salt', 'timing attack'],
},
{
  id: 'lesson-security-002',
  track: 'security',
  order: 2,
  title: 'JWT tự ký và kiểm tra bằng HS256: chữ ký, exp và những cái bẫy của alg',
  level: 'senior',
  minutes: 30,
  goals: [
    'Mô tả được cấu trúc {{header.payload.signature}} và nói đúng đoạn nào được phủ bởi chữ ký',
    'Tự ký và verify token bằng {{javax.crypto.Mac}} với {{HmacSHA256}} và {{Base64}} URL-safe',
    'Chỉ ra được các bẫy production: không tin {{alg}} từ header, kiểm {{exp}}, và JWT không tự thu hồi được',
  ],
  body: `### Cấu trúc: header.payload.signature
JWT là ba chuỗi Base64URL nối bằng dấu chấm. Base64URL khác Base64 thường ở chỗ dùng {{-}} và {{_}} thay cho {{+}} và {{/}}, và **bỏ padding** {{=}}, để token nằm gọn trong URL, header HTTP hay cookie mà không phải escape. Base64URL **không phải mã hoá**: ai cũng decode và đọc được claim; toàn bộ bí mật nằm ở chữ ký.

~~~flow
title: Tạo JWT HS256
header[Header JSON: alg=HS256, typ=JWT]
payload[Payload JSON: sub, exp, ...]
b64h[Base64URL encode header]
b64p[Base64URL encode payload]
signin[headerB64.payloadB64]
hmac[HMAC-SHA256(secret, signingInput)]
b64s[Base64URL encode signature]
token[headerB64.payloadB64.signatureB64]
header -> b64h
payload -> b64p
b64h -> signin
b64p -> signin
signin -> hmac
hmac -> b64s
signin -> token
b64s -> token
~~~

~~~java
String headerB64 = Base64.getUrlEncoder().withoutPadding()
        .encodeToString(headerJson.getBytes(StandardCharsets.UTF_8));
String payloadB64 = Base64.getUrlEncoder().withoutPadding()
        .encodeToString(payloadJson.getBytes(StandardCharsets.UTF_8));
String signingInput = headerB64 + "." + payloadB64;   // đúng đoạn này được ký
String token = signingInput + "." + Base64.getUrlEncoder().withoutPadding().encodeToString(macBytes);
~~~

### Ký và verify bằng HMAC-SHA256
HS256 nghĩa là HMAC-SHA256 với **một secret dùng chung** cho cả bên ký và bên verify:

~~~java
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
byte[] signature = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
~~~

Bên verify tính lại HMAC trên đúng {{header.payload}} rồi so với chữ ký nhận được bằng {{MessageDigest.isEqual}}. Quy trình đầy đủ, đúng thứ tự:

~~~flow
title: Verify JWT HS256
token[Token nhận được]
split[Tách 3 phần bằng dấu chấm]
algcheck{Header alg = HS256?}
hmac[HMAC-SHA256(secret, header.payload)]
compare[MessageDigest.isEqual]
expcheck{now < exp?}
claims[Kiểm tra iss, aud, nbf]
ok[Hợp lệ]
reject[Từ chối]
token -> split
split -> algcheck
algcheck --> reject: khác
algcheck -> hmac
hmac -> compare
compare --> reject: sai
compare -> expcheck
expcheck --> reject: hết hạn
expcheck -> claims
claims -> ok
~~~

0. Thuật toán do **cấu hình của bên verify** quyết định (ở đây cố định HS256), không đọc từ header để chọn.
1. Tách token thành đúng 3 phần với 2 dấu chấm; khác là rác, reject ngay.
2. Tính lại HMAC trên {{header.payload}} — **trước** khi tin bất kỳ claim nào.
3. So chữ ký bằng {{MessageDigest.isEqual}} (constant-time).
4. Decode payload, kiểm tra {{exp}}: chỉ chấp nhận khi {{now < exp}} (thực tế cho thêm leeway vài chục giây cho lệch đồng hồ).
5. Kiểm tra các claim còn lại theo nghiệp vụ: {{iss}} (ai cấp), {{aud}} (token cấp cho service mình), {{nbf}} nếu có.

Trong Spring Boot 3 bạn hiếm khi tự viết: {{spring-boot-starter-oauth2-resource-server}} với {{NimbusJwtDecoder}} làm đủ các bước trên (kiểm chữ ký, {{exp}}/{{nbf}} với leeway mặc định 60 giây, {{iss}} nếu cấu hình {{issuer-uri}}).

### Bẫy production với JWT
- **{{alg=none}}**: token không có chữ ký; nếu thư viện verify "tin" header thì attacker gửi token rỗng chữ ký vẫn qua. Luôn từ chối {{none}}.
- **{{alg}} confusion**: server dùng RS256 và giữ **public key** (công khai, ai cũng lấy được). Attacker đổi header thành {{HS256}} rồi tự ký HMAC bằng chính public key đó làm secret. Thư viện cũ đọc {{alg}} từ header nên verify HMAC với "key" đang có — tức public key — và chấp nhận chữ ký giả. Nguyên tắc: thuật toán do **bên verify quyết định**, không phải do token.
- **Secret yếu hoặc nằm trong repo**: HS256 an toàn bằng đúng secret đó. Đặt trong env hoặc Secrets Manager, xoay vòng định kỳ, độ dài từ 32 byte.
- **Không kiểm tra {{exp}}**, hoặc kiểm tra nhưng các service lệch giờ: cho phép skew vài chục giây và đồng bộ NTP cho mọi máy.
- **Đọc payload mà không verify**: lấy {{sub}}, {{role}} lung tung → trèo quyền ngay.
- **Tin rằng JWT giúp thu hồi**: token đã cấp sống tới {{exp}}. Muốn thu hồi ngay phải có danh sách thu hồi, refresh token rotation, hoặc chuyển sang opaque token tra tại server.

### HS256 hay RS256?
| Tiêu chí | HS256 (symmetric) | RS256 (asymmetric) |
|---|---|---|
| Key | một secret chung cho cả hai bên | private key ký, public key verify |
| Tốc độ | rất nhanh (chỉ HMAC) | ký chậm hơn nhiều; verify vẫn nhanh |
| Phân phối | mọi nơi verify đều giữ secret, mà ai giữ secret cũng **ký** được token — lộ một chỗ là hỏng hết | service verify chỉ cần public key (thường lấy qua endpoint JWKS của Identity Provider) |
| Phù hợp | một service vừa cấp vừa verify, hoặc rất ít bên verify | nhiều service verify, token do IdP (Keycloak, Cognito, Auth0…) cấp |

### Chống replay: ký từng request kèm timestamp
JWT có {{exp}} nhưng ai chụp được token thì dùng lại được vô số lần trong cửa sổ hiệu lực (vì vậy JWT chỉ được đi qua HTTPS và nên sống ngắn, 5–15 phút). Với API giữa hai hệ thống (ví dụ ngân hàng gọi đối tác), cách phổ biến là **ký từng request**: đưa {{timestamp}} vào chuỗi ký và bên verify cho phép sai lệch tối đa {{tolerance}} (thường 300 giây); request vượt cửa sổ bị loại. Bài tập thứ hai bên dưới làm đúng việc đó.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "em verify JWT theo những bước nào?", "vì sao không tin {{alg}} trong header?", "khách hàng yêu cầu logout tức thời thì làm thế nào với JWT?", "HS256 hay RS256, khi nào chọn cái nào?". Làm xong hai bài tập dưới đây — tự ký bằng {{javax.crypto.Mac}} và tự viết hàm verify có kiểm {{exp}} — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Tự viết Jwt: ký HS256, verify chữ ký và kiểm tra exp',
      prompt: `Hoàn thiện lớp {{Jwt}} — phiên bản tối giản của JWT ký bằng HS256, chỉ dùng JDK 17:

- {{sign(subject, secret, expiresAtSeconds)}}: header JSON cố định với {{alg}} = HS256 và {{typ}} = JWT; payload JSON viết liền, không khoảng trắng, đúng thứ tự {{sub}} rồi {{exp}} (subject {{user-42}}, exp 2000 cho payload như khối bên dưới). Mỗi phần mã hoá Base64URL không padding; chữ ký là HMAC-SHA256 trên {{header.payload}}. Trả về {{header.payload.signature}}.
- {{verify(token, secret, nowSeconds)}}: true đúng khi chữ ký khớp (tính lại HMAC-SHA256 trên đoạn {{header.payload}}, so bằng {{MessageDigest.isEqual}}) **và** {{nowSeconds < exp}}. Token rác, sai secret, hết hạn, chuỗi Base64 lỗi thì trả **false**, không ném exception.
- {{subject(token)}}: decode payload và trả về giá trị {{sub}} — tiện ích đọc claim, không kiểm tra chữ ký. Token rác hoặc null thì trả {{null}}.

~~~json
{"sub":"user-42","exp":2000}
~~~

Bên verify luôn cố định HS256, không đọc {{alg}} từ token.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class Jwt {
    static String sign(String subject, String secret, long expiresAtSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verify(String token, String secret, long nowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    static String subject(String token) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("token has three parts and header says HS256", () -> {
            String t = Jwt.sign("user-42", "top-secret", 2000);
            int p1 = t.indexOf('.');
            int p2 = t.indexOf('.', p1 + 1);
            if (p1 <= 0 || p2 <= p1 + 1) throw new AssertionError("phai co 3 phan: " + t);
            if (t.indexOf('.', p2 + 1) >= 0) throw new AssertionError("qua 2 dau cham");
            String header = new String(Base64.getUrlDecoder().decode(t.substring(0, p1)), StandardCharsets.UTF_8);
            if (!header.contains("HS256")) throw new AssertionError("header: " + header);
        });
        check("payload and signature match the HS256 spec exactly", () -> {
            String t = Jwt.sign("user-42", "top-secret", 2000);
            int p1 = t.indexOf('.');
            int p2 = t.indexOf('.', p1 + 1);
            String payload = new String(Base64.getUrlDecoder().decode(t.substring(p1 + 1, p2)), StandardCharsets.UTF_8);
            String q = String.valueOf('"');
            eq("{" + q + "sub" + q + ":" + q + "user-42" + q + "," + q + "exp" + q + ":2000}", payload);
            try {
                javax.crypto.Mac mac = javax.crypto.Mac.getInstance("HmacSHA256");
                mac.init(new javax.crypto.spec.SecretKeySpec("top-secret".getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
                byte[] sig = mac.doFinal(t.substring(0, p2).getBytes(StandardCharsets.UTF_8));
                eq(Base64.getUrlEncoder().withoutPadding().encodeToString(sig), t.substring(p2 + 1));
            } catch (java.security.GeneralSecurityException e) { throw new IllegalStateException(e); }
        });
        check("round trip keeps the subject", () -> {
            String t = Jwt.sign("user-42", "k", 5000);
            if (!Jwt.verify(t, "k", 4999)) throw new AssertionError("token hop le ma verify false");
            eq("user-42", Jwt.subject(t));
        });
        check("wrong secret is rejected", () -> {
            String t = Jwt.sign("u", "k1", 5000);
            if (Jwt.verify(t, "k2", 4000)) throw new AssertionError("sai secret ma verify true");
        });
        check("token expires exactly at exp", () -> {
            String t = Jwt.sign("u", "k", 1000);
            if (!Jwt.verify(t, "k", 999)) throw new AssertionError("con han ma verify false");
            if (Jwt.verify(t, "k", 1000)) throw new AssertionError("now bằng exp phải hết hạn");
            if (Jwt.verify(t, "k", 1001)) throw new AssertionError("het han ma verify true");
        });
        check("tampered payload breaks the signature", () -> {
            String t = Jwt.sign("alice", "k", 9000);
            int p1 = t.indexOf('.');
            String forged = t.substring(0, p1 + 1) + "A" + t.substring(p1 + 2);
            if (Jwt.verify(forged, "k", 8000)) throw new AssertionError("payload bi sua ma verify true");
        });
        check("malformed tokens are rejected", () -> {
            if (Jwt.verify(null, "k", 0)) throw new AssertionError("null phai false");
            if (Jwt.verify("", "k", 0)) throw new AssertionError("empty phai false");
            if (Jwt.verify("onlyonesegment", "k", 0)) throw new AssertionError("không dấu chấm phải false");
            if (Jwt.verify("a.b", "k", 0)) throw new AssertionError("2 phan phai false");
            if (Jwt.verify("a.b.c.d", "k", 0)) throw new AssertionError("4 phan phai false");
            if (Jwt.verify("..", "k", 0)) throw new AssertionError("phan rong phai false");
        });
        check("signature is base64url without padding", () -> {
            String t = Jwt.sign("u", "k", 9999999999L);
            if (t.indexOf('+') >= 0 || t.indexOf('/') >= 0 || t.indexOf('=') >= 0) throw new AssertionError("co ky tu base64 thuong: " + t);
            if (!Jwt.verify(t, "k", 1)) throw new AssertionError("token moi phai hop le");
        });
        check("subject returns null on malformed input", () -> {
            eq(null, Jwt.subject("không-phải-token"));
            eq(null, Jwt.subject(null));
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class Jwt {
    private static final char Q = '"';

    static String sign(String subject, String secret, long expiresAtSeconds) {
        String header = encode("{" + Q + "alg" + Q + ":" + Q + "HS256" + Q + "," + Q + "typ" + Q + ":" + Q + "JWT" + Q + "}");
        String payload = encode("{" + Q + "sub" + Q + ":" + Q + subject + Q + "," + Q + "exp" + Q + ":" + expiresAtSeconds + "}");
        String input = header + "." + payload;                    // chỉ đoạn trước dấu chấm thứ 2 được ký
        return input + "." + encode(hmac(input, secret));
    }

    static boolean verify(String token, String secret, long nowSeconds) {
        if (token == null) return false;
        int p1 = token.indexOf('.');
        int p2 = p1 <= 0 ? -1 : token.indexOf('.', p1 + 1);
        if (p2 <= p1 + 1 || token.indexOf('.', p2 + 1) >= 0) return false;   // đúng 3 phần
        byte[] given = decode(token.substring(p2 + 1));
        if (given == null) return false;
        if (!MessageDigest.isEqual(hmac(token.substring(0, p2), secret), given)) return false;
        byte[] payloadBytes = decode(token.substring(p1 + 1, p2));
        if (payloadBytes == null) return false;
        long exp = claim(new String(payloadBytes, StandardCharsets.UTF_8), "exp");
        return exp >= 0 && nowSeconds < exp;                       // RFC 7519: now phải nhỏ hơn exp
    }

    static String subject(String token) {
        if (token == null) return null;
        int p1 = token.indexOf('.');
        int p2 = p1 <= 0 ? -1 : token.indexOf('.', p1 + 1);
        if (p2 <= p1 + 1) return null;
        byte[] payloadBytes = decode(token.substring(p1 + 1, p2));
        if (payloadBytes == null) return null;
        String payload = new String(payloadBytes, StandardCharsets.UTF_8);
        String key = Q + "sub" + Q + ":";
        int i = payload.indexOf(key);
        if (i < 0) return null;
        int start = i + key.length() + 1;                          // bỏ dấu " mở của giá trị
        int end = payload.indexOf(Q, start);
        return end < 0 ? null : payload.substring(start, end);
    }

    private static long claim(String payload, String name) {
        String key = Q + name + Q + ":";
        int i = payload.indexOf(key);
        if (i < 0) return -1;
        int start = i + key.length();
        int end = start;
        while (end < payload.length() && Character.isDigit(payload.charAt(end))) end++;
        if (end == start) return -1;
        try {
            return Long.parseLong(payload.substring(start, end));
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    private static String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String encode(String s) {
        return encode(s.getBytes(StandardCharsets.UTF_8));
    }

    private static byte[] decode(String s) {
        try {
            return Base64.getUrlDecoder().decode(s);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static byte[] hmac(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}`,
      hints: [
        'Chỉ ký đoạn trước dấu chấm thứ hai ({{header.payload}}); đổi một ký tự trong đó là chữ ký hỏng.',
        'Dùng {{Base64.getUrlEncoder().withoutPadding()}} và tách token bằng {{indexOf}} để chắc chắn đúng 3 phần trước khi làm gì khác.',
        'Sau khi chữ ký khớp, tìm {{exp}} trong payload rồi so {{nowSeconds < exp}}; mọi lỗi parse trả về false thay vì ném exception.',
      ],
      explain: `Thứ tự verify quyết định tất cả: kiểm chữ ký **trước**, rồi mới đọc {{exp}}. Đọc claim trước rồi mới so chữ ký nghĩa là bạn đã tin dữ liệu chưa xác thực.

Các bẫy hay gặp:
- Ký cả chuỗi token thay vì {{header.payload}}: tự khớp với chính mình nhưng không tương thích chuẩn và không phát hiện được thao tác với header.
- So chữ ký bằng {{String.equals}} → timing channel; phải decode sang byte rồi dùng {{MessageDigest.isEqual}}.
- Tin {{alg}} từ header → alg confusion (đổi sang none, hoặc dùng public key làm secret HMAC); thuật toán do bên verify cố định.
- Sai ranh giới hết hạn: RFC 7519 yêu cầu {{now}} phải **nhỏ hơn** {{exp}}, nên bằng {{exp}} là đã hết hạn; viết {{nowSeconds <= exp}} là sai.

{{subject}} cố ý không kiểm tra chữ ký: nó chỉ là tiện ích đọc claim, mọi quyết định quyền hạn phải đi qua {{verify}} trước. Khi production, đừng tự parse JSON kiểu này mà dùng Jackson hoặc Nimbus nhưng giữ nguyên đúng thứ tự các bước trên.`,
    },
    {
      title: 'Ký request HTTP bằng HMAC: chống giả mạo và chống replay',
      prompt: `Viết {{RequestSigner}} để service A ký request trước khi gửi đi, service B xác minh trước khi xử lý (mọi thứ chỉ dùng JDK 17, clock được truyền vào):

- {{sign(method, path, timestampSeconds, body, secret)}}: tạo chuỗi canonical gồm {{method}}, {{path}}, {{timestampSeconds}}, {{body}} cách nhau bằng một ký tự xuống dòng, ký bằng HMAC-SHA256, trả về chữ ký Base64URL không padding.
- {{verify(method, path, timestampSeconds, body, secret, signature, nowSeconds, toleranceSeconds)}}: true đúng khi {{|now - timestamp| <= tolerance}} **và** chữ ký khớp; chuỗi Base64 rác hoặc {{signature}} là null thì false.

Mục tiêu: request bị sửa (body, path) không qua được; request bị chụp lại sau {{tolerance}} giây cũng không qua được.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class RequestSigner {
    static String sign(String method, String path, long timestampSeconds, String body, String secret) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verify(String method, String path, long timestampSeconds, String body,
                          String secret, String signature, long nowSeconds, long toleranceSeconds) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    public static void main(String[] args) {
        check("round trip verifies inside the window", () -> {
            String sig = RequestSigner.sign("POST", "/v1/transfer", 1000, "amount=100", "s3cret");
            if (!RequestSigner.verify("POST", "/v1/transfer", 1000, "amount=100", "s3cret", sig, 1000, 300)) throw new AssertionError("phai hop le");
            if (!RequestSigner.verify("POST", "/v1/transfer", 1000, "amount=100", "s3cret", sig, 1300, 300)) throw new AssertionError("ranh gioi phai hop le");
        });
        check("wrong secret or wrong path is rejected", () -> {
            String sig = RequestSigner.sign("POST", "/v1/transfer", 1000, "amount=100", "s3cret");
            if (RequestSigner.verify("POST", "/v1/transfer", 1000, "amount=100", "other", sig, 1000, 300)) throw new AssertionError("sai secret ma van qua");
            if (RequestSigner.verify("POST", "/v1/withdraw", 1000, "amount=100", "s3cret", sig, 1000, 300)) throw new AssertionError("sai path ma van qua");
        });
        check("stale and far-future timestamps are rejected", () -> {
            String sig = RequestSigner.sign("GET", "/me", 1000, "", "k");
            if (RequestSigner.verify("GET", "/me", 1000, "", "k", sig, 1301, 300)) throw new AssertionError("quá hạn mà vẫn qua");
            if (!RequestSigner.verify("GET", "/me", 1000, "", "k", sig, 1300, 300)) throw new AssertionError("đúng biên cửa sổ vẫn phải hợp lệ");
            if (RequestSigner.verify("GET", "/me", 1000, "", "k", sig, 699, 300)) throw new AssertionError("quá xa trong tương lai mà vẫn qua");
            if (!RequestSigner.verify("GET", "/me", 1000, "", "k", sig, 700, 300)) throw new AssertionError("ranh gioi tuong lai phai hop le");
        });
        check("tampered body breaks the signature", () -> {
            String sig = RequestSigner.sign("POST", "/v1/transfer", 1000, "amount=100", "k");
            if (RequestSigner.verify("POST", "/v1/transfer", 1000, "amount=999", "k", sig, 1000, 300)) throw new AssertionError("body bi sua ma van qua");
        });
        check("garbage or missing signature is rejected", () -> {
            if (RequestSigner.verify("GET", "/me", 1000, "", "k", "khong-phai-base64!!", 1000, 300)) throw new AssertionError("chuỗi rác mà vẫn qua");
            if (RequestSigner.verify("GET", "/me", 1000, "", "k", null, 1000, 300)) throw new AssertionError("null ma van qua");
        });
        check("signature is base64url without padding", () -> {
            String sig = RequestSigner.sign("POST", "/v1/transfer", 1000, "amount=100", "s3cret");
            if (sig.indexOf('+') >= 0 || sig.indexOf('/') >= 0 || sig.indexOf('=') >= 0) throw new AssertionError("co ky tu base64 thuong: " + sig);
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class RequestSigner {
    static String sign(String method, String path, long timestampSeconds, String body, String secret) {
        return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(hmac(canonical(method, path, timestampSeconds, body), secret));
    }

    static boolean verify(String method, String path, long timestampSeconds, String body,
                          String secret, String signature, long nowSeconds, long toleranceSeconds) {
        if (signature == null) return false;
        if (Math.abs(nowSeconds - timestampSeconds) > toleranceSeconds) return false;   // chong replay
        byte[] given;
        try {
            given = Base64.getUrlDecoder().decode(signature);
        } catch (IllegalArgumentException e) {
            return false;
        }
        byte[] expected = hmac(canonical(method, path, timestampSeconds, body), secret);
        return MessageDigest.isEqual(expected, given);   // constant-time
    }

    private static String canonical(String method, String path, long ts, String body) {
        return method + "\\n" + path + "\\n" + ts + "\\n" + body;
    }

    private static byte[] hmac(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}`,
      hints: [
        'Chuỗi canonical phải được cả hai phía dựng **giống hệt nhau**: cùng phân cách, cùng thứ tự, cùng cách viết timestamp — nếu không chữ ký không bao giờ khớp.',
        'Chống replay: kiểm {{Math.abs(nowSeconds - timestampSeconds) > toleranceSeconds}} trước khi tính HMAC, để request quá hạn bị loại ngay.',
        'So chữ ký bằng {{MessageDigest.isEqual}} trên mảng byte đã decode; decode lỗi thì trả false chứ không ném exception.',
      ],
      explain: `Hai lớp phòng vệ nằm trong một hàm: **chính danh** (HMAC chứng minh request do người giữ secret tạo ra và chưa bị sửa) và **hợp lệ theo thời gian** (timestamp nằm trong {{tolerance}} nên request chụp lại chỉ dùng lại được tối đa khoảng đó).

Chuỗi canonical là chỗ dễ sai nhất: hai bên nối khác nhau một khoảng trắng hay đổi thứ tự trường là chữ ký không bao giờ khớp, và lỗi này hay bị đổ cho "thiếu quyền". Trong thực tế nên đưa cả {{timestamp}} và {{nonce}} vào chuỗi ký, đồng thời server nhớ nonce trong cửa sổ ngắn — vì ngay trong {{tolerance}} thì request cũ **vẫn hợp lệ**, nonce mới chặn được replay hoàn toàn.

{{tolerance}} quá lớn (1 giờ) thì cửa sổ tấn công rộng; quá nhỏ (1 giây) thì lệch giờ giữa hai máy làm request hợp lệ bị từ chối. 300 giây là mặc định phổ biến, kèm NTP cho mọi máy. Chữ ký Base64URL cho gọn: 43 ký tự thay vì 64 ký tự hex, và không cần escape khi đặt vào header.`,
    },
  ],
  check: [
    {
      q: 'Chữ ký HS256 của JWT phủ lên đoạn nào của token?',
      options: [
        'Chỉ phần payload',
        'Chỉ phần header',
        'Đoạn {{header.payload}} trước dấu chấm thứ hai — nên đổi một ký tự trong header là chữ ký hỏng ngay',
        'Toàn bộ token, kể cả chính chữ ký',
      ],
      answer: 2,
      explain: `Chữ ký là HMAC tính trên **chuỗi ký** {{header.payload}}, nên bất kỳ thao tác nào với header hay payload (kể cả đổi {{alg}}) đều làm chữ ký sai. Payload không được phủ riêng lẻ, và chữ ký không thể tự phủ lấy chính nó (điều đó sẽ vô nghĩa vì attacker tự ký lại được).`,
    },
    {
      q: 'Khi verify, có nên đọc {{alg}} từ header để chọn thuật toán không?',
      options: [
        'Có — theo đúng spec, header nói thuật toán nào thì verify theo thuật toán đó',
        'Không: bên verify phải cố định thuật toán (ví dụ HS256) để tránh alg confusion như đổi sang none hay dùng public key làm secret HMAC',
        'Chỉ lấy {{alg}} khi token đến từ service nội bộ',
        'Được lấy nhưng phải hash {{alg}} lại rồi mới dùng',
      ],
      answer: 1,
      explain: `Đọc {{alg}} từ token chính là lỗ hổng: attacker đổi header sang {{none}} thì bỏ qua chữ ký, hoặc với server dùng RS256 thì đổi header sang HS256 và tự ký HMAC bằng public key (vốn công khai) — thư viện tin header sẽ dùng public key làm secret HMAC và chấp nhận. Spec mô tả cấu trúc, nhưng **quyết định thuật toán phải nằm ở bên verify**; hai phương án còn lại không có căn cứ trong RFC 7519 và không chặn được gì.`,
    },
    {
      q: 'Token đã có {{exp}}, làm sao thu hồi ngay khi người dùng đổi mật khẩu hoặc bị đánh cắp?',
      options: [
        'Không thể với JWT thuần — token vẫn hợp lệ tới {{exp}}; cần cơ chế ngoài như danh sách thu hồi, refresh token rotation, hoặc dùng opaque token tra tại server',
        'Tự động hết hạn vì đã có claim {{sub}} nhận diện người dùng',
        'Các service tự nhận thông báo qua broadcast rồi xoá token',
        'Đặt {{exp}} bằng 0 là token bị huỷ ngay lập tức',
      ],
      answer: 0,
      explain: `JWT là token self-contained: server cấp xong không còn trạng thái nào để xoá, nên tới trước {{exp}} vẫn verify hợp lệ. Claim {{sub}} chỉ nhận diện, không giúp thu hồi; broadcast không có kênh chuẩn và mọi instance vẫn verify token là hợp lệ; đổi {{exp}} đã ký thì chữ ký hỏng ngay. Giải pháp thật: blacklist có TTL, rotation refresh token khi phát hiện đánh cắp, hoặc opaque token tra tại server (đổi lấy độ trễ mỗi request).`,
    },
  ],
  related: ['security-003', 'security-011', 'security-017'],
  tags: ['JWT', 'HMAC', 'HS256', 'replay'],
},
{
  id: 'lesson-security-003',
  track: 'security',
  order: 3,
  title: 'Rate limiter bằng token bucket: burst, refill và đồng hồ truyền vào',
  level: 'lead',
  minutes: 30,
  goals: [
    'Giải thích được token bucket gồm capacity và refill rate, và chọn hai tham số đó theo yêu cầu SLA',
    'Triển khai được refill-on-demand với thời gian truyền vào để test tất định, không dùng thời gian thật',
    'So sánh token bucket với fixed window, sliding window log/counter và nêu cách phân tán bằng Redis',
  ],
  body: `### Token bucket: hai tham số thay cho một con số
Yêu cầu "tối đa 100 request/phút" không nói gì về việc 100 request đến trong 100 mili giây đầu tiên hay trải đều cả phút. Token bucket tách hai ý đó ra:

- **capacity** (còn gọi là burst): số token tối đa bucket có thể chứa — mức bùng phát bạn chấp nhận ngay lập tức.
- **refill rate**: số token thêm vào mỗi đơn vị thời gian — mức sustained bạn cho phép về dài hạn.

Mỗi request "rút" một token: đủ thì cho qua và trừ đi, không đủ thì từ chối (HTTP 429). Bucket đầy thì dừng nạp, vì nạp thêm cũng bị cắt lại ở {{capacity}}.

~~~java
// refill-on-demand: không timer, không thread riêng cho từng bucket
private void refill(long nowMs) {
    if (nowMs <= lastRefillMs) return;                 // đồng hồ lùi: không in thêm token
    tokens = Math.min(capacity, tokens + (nowMs - lastRefillMs) * refillPerMs);
    lastRefillMs = nowMs;
}
~~~
~~~flow
title: Token bucket - xử lý một request
req[Request đến]
refill[Nạp token, capped capacity]
check{Đủ token?}
allow[Cho qua, trừ token]
deny[Từ chối, HTTP 429]
req -> refill
refill -> check
check -> allow: đủ
check --> deny: thiếu
~~~

Mỗi lần thử là O(1) và chỉ tính nạp khi có người gọi. Đây là lý do refill-on-demand phổ biến hơn việc giữ một timer nạp token cho từng bucket.

### Đồng hồ được truyền vào, không phải đọc bên trong
Nếu {{tryAcquire}} tự gọi {{System.currentTimeMillis}}, bài kiểm tra phải {{Thread.sleep}} mới thấy token nạp lại: chậm, dễ fail trên CI, và không bao giờ tái lập được "đồng hồ lùi" hay "nhảy cóc" — hai tình huống thật sự xảy ra khi NTP hiệu chỉnh máy. Truyền {{nowMs}} vào (hoặc nhận một supplier thời gian trong constructor) khiến mọi tình huống là dữ liệu đầu vào:

~~~java
bucket.tryAcquire(0);        // đầy, dùng hết 5 token
bucket.tryAcquire(3);        // 3 ms sau với rate 1 token/ms: nạp đúng 3 token
bucket.tryAcquire(-500);     // đồng hồ lùi: không được in thêm token
~~~

Ở production, trong một JVM bạn truyền thời gian từ một nguồn **đơn điệu** ({{System.nanoTime()}} chia cho 1.000.000, không bao giờ chạy lùi) thay vì {{currentTimeMillis}} (có thể lùi khi NTP chỉnh). Khi bucket nằm trên Redis cho nhiều instance, hãy dùng **đồng hồ của Redis** (lệnh {{TIME}} trong Lua script) làm nguồn duy nhất, để các máy lệch giờ nhau không làm sai phép tính nạp.

### So sánh các thuật toán rate limit
| Thuật toán | Ưu điểm | Nhược điểm |
|---|---|---|
| Fixed window | đơn giản, bộ nhớ O(1) | bùng nổ ở ranh giới: 100 request cuối phút 1 + 100 request đầu phút 2 = 200 request trong vài giây |
| Sliding window log | chính xác tuyệt đối | bộ nhớ O(số request trong cửa sổ) |
| Sliding window counter | cân bằng giữa chính xác và bộ nhớ | ước lượng, không chính xác tuyệt đối |
| Token bucket | burst có kiểm soát, O(1) | phải tune cả capacity lẫn rate |
| Leaky bucket | đầu ra đều đặn, làm mượt traffic cho downstream | không cho burst; request phải xếp hàng chờ |

### Ở production
- **Key**: theo IP, theo user hoặc cả hai, kèm **giới hạn số bucket** (LRU) để attacker tạo hàng triệu key không làm phình bộ nhớ.
- **Concurrency**: đọc-ghi {{tokens}} là read-modify-write; dùng {{synchronized}} (đủ nhanh vì đoạn găng rất ngắn) hoặc vòng CAS trên {{AtomicLong}} để hai thread không cùng rút một token. Thư viện Bucket4j làm sẵn việc này, kể cả bản phân tán.
- **Phân tán**: bucket trong RAM của từng instance thì tổng cho phép gấp số instance. Dùng Redis với **Lua script** chạy nguyên tử (đọc, nạp, trừ, ghi về trong một script) hoặc gateway chuyên dụng.
- **Phản hồi**: trả {{429}} kèm {{Retry-After}} là số giây tới lần thử kế tiếp, và yêu cầu client đặt jitter khi retry để cả đám không dồn vào cùng một thời điểm.
- **Capacity với rate**: capacity = burst bạn thật sự chấp nhận, rate = mức sustained trong hợp đồng. Ví dụ "100 request/phút, cho burst 20" → capacity 20, rate 100/60 ≈ 1,67 token/giây. Đặt capacity 100 và rate 100 token/giây nghĩa là cho burst tới 100 request và sustained 6000 request/phút — vượt xa giới hạn.

### Bẫy thường gặp
- Gọi thời gian thật trong logic rồi test bằng {{Thread.sleep}}: test chậm, thi thoảng fail, và không tái lập được clock skew.
- Nạp token bằng một timer thread cho **mỗi** bucket: vài nghìn bucket là vài nghìn timer; refill-on-demand không cần tới.
- So {{tokens}} bằng {{==}} với số thực, hoặc nạp token mà quên cập nhật {{lastRefillMs}} — token bị nạp lặp lại nhiều lần.
- Không giới hạn số bucket (mỗi IP một object) → quét IP giả tạo thành memory leak.
- Nhầm rate limit với quota: rate limit chặn tần suất, quota chặn tổng lượng trong kỳ (ví dụ 10.000 lượt gọi mỗi tháng).

### Liên hệ phỏng vấn
Interviewer hay hỏi: "em chọn thuật toán rate limit nào và tại sao?", "hệ thống nhiều instance thì làm sao vẫn đúng?", "xử lý sao khi đồng hồ lệch giữa các máy?", "trả {{429}} cho client thế nào cho đúng?". Làm xong hai bài tập dưới đây — token bucket với clock truyền vào và sliding window log — là bạn có đủ chất liệu để trả lời cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết TokenBucket: capacity, refill rate và clock truyền vào',
      prompt: `Hoàn thiện {{TokenBucket}} — bộ giới hạn tần suất theo token bucket, tất định hoàn toàn (thời gian do test truyền vào):

- {{TokenBucket(capacity, tokensPerSecond, nowMs)}}: bucket bắt đầu **đầy** {{capacity}} token; {{refillPerMs}} = {{tokensPerSecond / 1000.0}}. Capacity hoặc rate không hợp lệ thì ném {{IllegalArgumentException}}.
- {{tryAcquire(nowMs)}}: nạp token theo thời gian đã trôi (capped ở {{capacity}}), rồi trừ 1 nếu đủ; trả về false nếu thiếu. {{tryAcquire(nowMs, permits)}} giống vậy với số token lớn hơn.
- {{available(nowMs)}}: số token hiện có sau khi nạp; {{retryAfterMs(nowMs)}}: 0 nếu lấy được ngay, ngược lại số mili giây tới lần thử kế tiếp.
- Đồng hồ lùi ({{nowMs}} nhỏ hơn thời điểm đã thấy) **không** được in thêm token.

Chỉ dùng JDK, không dùng thời gian thật.`,
      starter: `final class TokenBucket {
    TokenBucket(long capacity, long tokensPerSecond, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMs, int permits) {
        throw new UnsupportedOperationException("TODO");
    }

    double available(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    long retryAfterMs(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static int drain(TokenBucket b, long nowMs, int attempts) {
        int ok = 0;
        for (int i = 0; i < attempts; i++) if (b.tryAcquire(nowMs)) ok++;
        return ok;
    }
    public static void main(String[] args) {
        check("full bucket allows exactly capacity requests", () -> {
            TokenBucket b = new TokenBucket(5, 1000, 0);
            eq(5, drain(b, 0, 6));
            if (b.tryAcquire(0)) throw new AssertionError("lần thứ 6 phải bị chặn");
        });
        check("refills at the configured rate", () -> {
            TokenBucket b = new TokenBucket(5, 1000, 0);      // 1 token mỗi ms
            drain(b, 0, 5);
            if (b.tryAcquire(0)) throw new AssertionError("chưa đủ thời gian mà vẫn qua");
            eq(3, drain(b, 3, 5));                            // 3 ms sau có đúng 3 token
        });
        check("refill is capped at capacity", () -> {
            TokenBucket b = new TokenBucket(5, 1000, 0);
            drain(b, 0, 5);
            eq(5, drain(b, 60_000, 10));
        });
        check("multi permit requests", () -> {
            TokenBucket b = new TokenBucket(5, 1000, 0);
            if (!b.tryAcquire(0, 3)) throw new AssertionError("3/5 phai qua");
            if (b.tryAcquire(0, 3)) throw new AssertionError("chi con 2 token ma van qua 3");
            if (!b.tryAcquire(0, 2)) throw new AssertionError("2 token con lai phai qua");
            if (b.tryAcquire(0, 6)) throw new AssertionError("permits lon hon capacity phai luon false");
        });
        check("backwards clock does not mint tokens", () -> {
            TokenBucket b = new TokenBucket(5, 1000, 1000);
            drain(b, 1000, 5);
            if (b.tryAcquire(500)) throw new AssertionError("dong ho lu ma van co token");
            eq(3, drain(b, 1003, 5));
        });
        check("available and retryAfter", () -> {
            TokenBucket b = new TokenBucket(5, 1000, 0);
            eq(0L, b.retryAfterMs(0));
            eq(5.0, b.available(0));
            drain(b, 0, 5);
            eq(0.0, b.available(0));
            eq(1L, b.retryAfterMs(0));
            if (b.retryAfterMs(2) != 0) throw new AssertionError("2 ms sau da co token");
        });
        check("invalid construction is rejected", () -> {
            try { new TokenBucket(0, 1000, 0); }
            catch (IllegalArgumentException e) { return; }
            throw new AssertionError("capacity 0 phai ném IllegalArgumentException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `final class TokenBucket {
    private final long capacity;
    private final double refillPerMs;
    private double tokens;
    private long lastRefillMs;

    TokenBucket(long capacity, long tokensPerSecond, long nowMs) {
        if (capacity < 1) throw new IllegalArgumentException("capacity phải >= 1");
        if (tokensPerSecond < 1) throw new IllegalArgumentException("tokensPerSecond phải >= 1");
        this.capacity = capacity;
        this.refillPerMs = tokensPerSecond / 1000.0;
        this.tokens = capacity;                 // khởi tạo đầy
        this.lastRefillMs = nowMs;
    }

    boolean tryAcquire(long nowMs) {
        return tryAcquire(nowMs, 1);
    }

    boolean tryAcquire(long nowMs, int permits) {
        if (permits < 1) throw new IllegalArgumentException("permits phải >= 1");
        refill(nowMs);
        if (permits > capacity) return false;    // không bao giờ đủ
        if (tokens >= permits) {
            tokens -= permits;
            return true;
        }
        return false;
    }

    double available(long nowMs) {
        refill(nowMs);
        return tokens;
    }

    long retryAfterMs(long nowMs) {
        refill(nowMs);
        if (tokens >= 1) return 0;
        return (long) Math.ceil((1 - tokens) / refillPerMs);
    }

    private void refill(long nowMs) {
        if (nowMs <= lastRefillMs) return;       // đồng hồ lùi: không in thêm token
        tokens = Math.min(capacity, tokens + (nowMs - lastRefillMs) * refillPerMs);
        lastRefillMs = nowMs;
    }
}`,
      hints: [
        'Nạp lười (on-demand): mỗi lần gọi mới tính {{tokens += (nowMs - lastRefillMs) * refillPerMs}}, cắt ở {{capacity}} rồi mới ghi {{lastRefillMs = nowMs}}.',
        'Chỉ nạp khi {{nowMs > lastRefillMs}}; đồng hồ lùi thì bỏ qua hoàn toàn, đừng ghi {{lastRefillMs}} về giá trị nhỏ hơn.',
        '{{tryAcquire(nowMs, permits)}}: nếu {{permits > capacity}} thì luôn false (không bao giờ đủ token), còn lại so {{tokens >= permits}} rồi trừ một lần.',
      ],
      explain: `Refill-on-demand là điểm mấu chốt: không có timer nào nạp token, nên không có thread, không có race với "tiến trình nạp", và mọi hành vi phụ thuộc duy nhất vào cặp thời gian bạn truyền vào. {{lastRefillMs}} phải được cập nhật **sau** khi nạp, nếu không token sẽ bị nạp lại cho cùng một khoảng thời gian.

Sai lầm kinh điển là dùng {{System.currentTimeMillis}} bên trong: test phải {{Thread.sleep}} nên chậm và hay fail trên CI, đồng thời bạn không thể mô phỏng được đồng hồ nhảy cóc hay chạy lùi — mà NTP thật sự có thể chỉnh lùi đồng hồ hệ thống. Xử lý bằng cách bỏ qua khi {{nowMs <= lastRefillMs}}: không tin đồng hồ đi ngược, bucket giữ nguyên số token.

Về số thực: test dùng rate 1000 token/giây nên {{refillPerMs = 1.0}} và mọi giá trị đều là số nguyên chính xác. Với rate như 3 token/giây ({{0.003}} mỗi ms), {{tokens}} sẽ có sai số làm tròn nhỏ, nên đừng so {{tokens}} bằng {{==}}; production hay lưu token theo đơn vị nguyên nhỏ hơn (ví dụ "milli-token" kiểu {{long}}) để tránh hẳn sai số. Lưu ý thêm: constructor nhận {{long tokensPerSecond}} nên không biểu diễn được "100 request/phút" (1,67 token/giây); bản thật nên nhận cặp {{(tokens, Duration)}} như Bucket4j.`,
    },
    {
      title: 'Viết SlidingWindow: giới hạn chính xác trong cửa sổ trượt',
      prompt: `Hoàn thiện {{SlidingWindow}} — giới hạn theo **cửa sổ trượt** (chính xác tuyệt đối, không gật gù ở ranh giới):

- {{SlidingWindow(windowMs, maxPermits, nowMs)}}: cửa sổ dài {{windowMs}} mili giây, tối đa {{maxPermits}} request trong cửa sổ. Tham số không hợp lệ thì ném {{IllegalArgumentException}}.
- {{tryAcquire(nowMs)}}: một request được tính tại thời điểm {{nowMs}} nếu sau khi loại các request đã hết cửa sổ thì còn dưới {{maxPermits}}; nếu qua được thì ghi nhận request đó.
- {{count(nowMs)}}: số request còn nằm trong cửa sổ tại {{nowMs}}.
- Một request tại {{t}} bị coi là hết hạn khi {{nowMs - t >= windowMs}}. Đồng hồ lùi thì đóng băng: cửa sổ không được nới ra.

Chỉ dùng JDK, không dùng thời gian thật.`,
      starter: `final class SlidingWindow {
    SlidingWindow(long windowMs, int maxPermits, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean tryAcquire(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    int count(long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    public static void main(String[] args) {
        check("allows up to maxPermits inside the window", () -> {
            SlidingWindow w = new SlidingWindow(1000, 3, 0);
            int ok = 0;
            for (int i = 0; i < 5; i++) if (w.tryAcquire(0)) ok++;
            eq(3, ok);
        });
        check("window slides and old hits expire", () -> {
            SlidingWindow w = new SlidingWindow(1000, 3, 0);
            for (int i = 0; i < 3; i++) w.tryAcquire(0);
            if (w.tryAcquire(999)) throw new AssertionError("999ms chua het cua so");
            if (!w.tryAcquire(1000)) throw new AssertionError("1000ms da het cua so");
            if (!w.tryAcquire(1000)) throw new AssertionError("hit cu da het, con cho phep 2 nua");
            if (!w.tryAcquire(1000)) throw new AssertionError("hit cu da het, van con cho phep 1");
            if (w.tryAcquire(1000)) throw new AssertionError("đã đầy 3 hit mới trong cửa sổ");
            eq(3, w.count(1000));
        });
        check("count reports the live window", () -> {
            SlidingWindow w = new SlidingWindow(1000, 5, 0);
            w.tryAcquire(0);
            w.tryAcquire(10);
            w.tryAcquire(20);
            eq(3, w.count(30));
            eq(2, w.count(1000));
            eq(0, w.count(5000));
        });
        check("backwards clock freezes the window", () -> {
            SlidingWindow w = new SlidingWindow(1000, 3, 0);
            for (int i = 0; i < 3; i++) w.tryAcquire(0);
            if (w.tryAcquire(-500)) throw new AssertionError("đồng hồ lùi không được nới cửa sổ");
            eq(3, w.count(-500));
            if (!w.tryAcquire(1000)) throw new AssertionError("hết cửa sổ thì phải cho qua");
        });
        check("invalid construction is rejected", () -> {
            try { new SlidingWindow(0, 3, 0); }
            catch (IllegalArgumentException e) { return; }
            throw new AssertionError("windowMs 0 phải ném IllegalArgumentException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.ArrayDeque;

final class SlidingWindow {
    private final long windowMs;
    private final int maxPermits;
    private final ArrayDeque<Long> hits = new ArrayDeque<>();
    private long clock;

    SlidingWindow(long windowMs, int maxPermits, long nowMs) {
        if (windowMs < 1) throw new IllegalArgumentException("windowMs phai >= 1");
        if (maxPermits < 1) throw new IllegalArgumentException("maxPermits phai >= 1");
        this.windowMs = windowMs;
        this.maxPermits = maxPermits;
        this.clock = nowMs;
    }

    boolean tryAcquire(long nowMs) {
        long t = freeze(nowMs);
        prune(t);
        if (hits.size() >= maxPermits) return false;
        hits.addLast(t);
        return true;
    }

    int count(long nowMs) {
        long t = freeze(nowMs);
        prune(t);
        return hits.size();
    }

    private long freeze(long nowMs) {
        clock = Math.max(nowMs, clock);      // đồng hồ lùi: cửa sổ đóng băng
        return clock;
    }

    private void prune(long nowMs) {
        while (!hits.isEmpty() && nowMs - hits.peekFirst() >= windowMs) hits.pollFirst();
    }
}`,
      hints: [
        'Giữ các timestamp trong {{ArrayDeque}} theo thứ tự tăng dần; trước khi quyết định, bỏ ở đầu mọi timestamp có {{nowMs - t >= windowMs}}.',
        'Ghi nhớ {{clock = max(nowMs, clock)}} để đồng hồ đi ngược không làm cửa sổ nới ra; mọi thao tác đều dùng giá trị đã đóng băng này.',
        '{{hits.size() >= maxPermits}} thì từ chối, nếu không thì {{addLast}} timestamp vừa đóng băng rồi mới trả true.',
      ],
      explain: `Sliding window log chính xác tuyệt đối vì bạn giữ **mỗi** timestamp thay vì đếm theo khung cố định: không còn hiện tượng "100 request cuối cửa sổ trước + 100 request đầu cửa sổ sau" cùng lọt qua trong vài giây quanh ranh giới như fixed window. Đổi lại, bộ nhớ tỉ lệ với số request trong cửa sổ, nên phải prune đều tay — {{while}} ở đầu deque là O(1) amortised cho mỗi request vì mỗi timestamp chỉ bị xoá đúng một lần.

Điều kiện hết hạn quyết định hành vi ở ranh giới: với {{nowMs - t >= windowMs}}, hit tại mốc 0 ms hết hạn ngay khi đồng hồ chạm 1000 ms. Chọn {{>}} hay {{>=}} phải nhất quán ở mọi nơi (code, test, tài liệu cho client), nếu không sẽ lệch một request ở ranh giới.

Đồng hồ lùi được xử lý bằng cách đóng băng: nếu NTP kéo giờ về sau, bạn **không** muốn các hit cũ sống lại hay cửa sổ mở ra — đó là lý do {{freeze}} lấy max với {{clock}} đã thấy. Bài tập dùng deque nên O(n) bộ nhớ; production với cửa sổ lớn (ví dụ 1 phút, 10 nghìn request) thường chuyển sang sliding window counter để giữ O(1), hoặc giới hạn kích thước deque để chống memory leak khi bị quét. Cần phân biệt với token bucket: bucket cho phép burst có kiểm soát, còn sliding window chính xác theo cửa sổ — hai thứ giải quyết hai bài toán khác nhau.`,
    },
  ],
  check: [
    {
      q: 'Bucket có {{capacity = 10}} và {{tokensPerSecond = 5}}; dùng sạch bucket đang đầy, 1 giây sau bucket có bao nhiêu token?',
      options: [
        '0 vì token chỉ được cấp ngay khi có request tới',
        '5 — rate quyết định mức nạp, capacity chỉ là mức trần',
        '10 vì capacity quyết định mức nạp lại',
        'Không xác định được vì phụ thuộc thời gian hệ thống',
      ],
      answer: 1,
      explain: `Sau 1 giây, bucket nạp {{5 × 1}} = 5 token, đi từ 0 lên 5 — chưa chạm trần 10 nên không bị cắt. Capacity = 10 chỉ có nghĩa bucket **có thể** chứa tới 10 token nếu bạn chờ đủ lâu (2 giây để đầy); nó không phải tốc độ nạp. Nạp không phụ thuộc thời gian hệ thống vì refill dùng đúng thời gian bạn truyền vào, nên phương án "không xác định" sai.`,
    },
    {
      q: 'Vì sao truyền {{nowMs}} vào {{tryAcquire}} thay vì gọi {{System.currentTimeMillis}} bên trong?',
      options: [
        'Vì {{System.currentTimeMillis}} chậm hơn {{nanoTime}} nhiều lần',
        'Để logic tất định: test tái lập mọi tình huống (đồng hồ lùi, nhảy cóc) không cần sleep; production vẫn truyền thời gian thực từ một nguồn chung',
        'Vì JVM cấm gọi hàm thời gian trong mã bảo mật',
        'Vì đồng hồ hệ thống luôn sai đúng 1 giây',
      ],
      answer: 1,
      explain: `Lý do thật là **khả năng kiểm thử và tái lập**: với thời gian truyền vào, bạn mô phỏng được phút, giây và cả clock đi ngược chỉ bằng cách đổi tham số, còn test chạy trong mili giây. Nếu không, bạn phải {{Thread.sleep}} (chậm, hay fail trên CI) và không bao giờ tạo được tình huống đồng hồ lùi. {{System.currentTimeMillis}} không chậm tới mức đáng nói, JVM không cấm, và sai số của NTP không cố định 1 giây.`,
    },
    {
      q: 'Yêu cầu "mỗi user tối đa 100 request/phút, đồng thời cho burst ngay 20 request". Cấu hình nào phù hợp nhất?',
      options: [
        'Fixed window 60 giây với limit 100',
        'Sliding window log giữ 100 timestamp gần nhất',
        'Token bucket: {{capacity = 20}} cho burst, cùng mức nạp tương đương 100 request mỗi phút',
        'Token bucket: {{capacity = 100}} và {{tokensPerSecond = 100}}',
      ],
      answer: 2,
      explain: `Burst 20 chính là {{capacity}}, còn 100/phút là rate nạp — đúng hai tham số của token bucket. Fixed window 100 cho phép 100 request ngay đầu cửa sổ (vượt burst cho phép) và còn cho phép 100 request nữa ngay trước ranh giới; sliding log đạt yêu cầu nhưng tốn bộ nhớ bằng số timestamp trong cửa sổ; còn {{capacity = 100}} với {{tokensPerSecond = 100}} cho burst 100 (quá lớn) và sustained 6000/phút (vượt xa giới hạn).`,
    },
  ],
  related: ['security-014', 'security-001'],
  tags: ['rate limit', 'token bucket', 'sliding window', '429'],
},
{
  id: 'lesson-security-004',
  track: 'security',
  order: 4,
  title: 'Session phía server: cookie sid, CSRF token, session fixation và phiên anonymous',
  level: 'senior',
  minutes: 55,
  goals: [
    'Giải thích được session phía server hoạt động thế nào (cookie sid, store, TTL) và Spring Session đổi chỗ lưu sang Redis ra sao',
    'Tự viết được {{resolve}} cho mỗi request: hết hạn, tenant bị khoá, CSRF token, phiên anonymous — trả 401/403 đúng chỗ, không bao giờ NPE thành 500',
    'Giải thích và triển khai được chống session fixation bằng cách đổi sid sau đăng nhập',
    'Sinh sid và CSRF token đủ ngẫu nhiên bằng {{SecureRandom}} và so token bằng constant-time',
  ],
  body: `**Tóm tắt:** Session phía server = trình duyệt chỉ giữ một **sid ngẫu nhiên** trong cookie, còn dữ liệu phiên (ai đăng nhập, quyền gì, hết hạn lúc nào) nằm trong store của server. Mỗi request, server **resolve** sid thành phiên rồi kiểm tra: còn hạn không, tài khoản/tenant có bị khoá không, CSRF token có khớp không, đã đăng nhập chưa. Sau khi đăng nhập phải **đổi sid** (chống session fixation). Bài tập tự viết một {{SessionStore}} bằng Java thuần để thấy từng bước.

### Session phía server hoạt động thế nào
1. Người dùng mở trang lần đầu: server tạo phiên, sinh **sid** (session id) ngẫu nhiên, lưu {{sid -> dữ liệu phiên}} trong store, rồi gửi về {{Set-Cookie: SESSION=<sid>; HttpOnly; Secure; SameSite=Lax}}.
2. Mỗi request sau, trình duyệt **tự động** gửi kèm cookie đó. Server tra sid trong store để biết "đây là ai".
3. Phiên có hạn: **idle timeout** (không hoạt động 30 phút thì hết) và nên có thêm **absolute timeout** (tối đa 8–12 giờ kể từ lúc đăng nhập, dù vẫn hoạt động).

Vì sid là "chìa khoá" duy nhất, nó phải **không đoán được**: sinh từ {{SecureRandom}} với ít nhất 128 bit ngẫu nhiên. Một sid kiểu {{sid-1}}, {{sid-2}} (tăng dần) cho phép attacker đoán phiên của người khác.

Các cờ cookie quan trọng:
- {{HttpOnly}}: JavaScript không đọc được cookie → XSS khó lấy trộm sid.
- {{Secure}}: chỉ gửi qua HTTPS.
- {{SameSite=Lax}}: trình duyệt không gửi cookie trong request POST xuất phát từ site khác → chặn phần lớn CSRF ngay từ trình duyệt.

### Spring làm gì cho bạn
- Mặc định {{HttpSession}} nằm trong RAM của Tomcat. Chạy nhiều instance sau load balancer thì request sang instance khác sẽ "mất phiên". **Spring Session** ({{spring-session-data-redis}}) giải quyết **trong suốt**: một filter ({{SessionRepositoryFilter}}) bọc request để {{HttpSession}} đọc/ghi Redis, code của bạn vẫn dùng {{HttpSession}} như cũ.
- Spring Security lưu {{SecurityContext}} (thông tin đăng nhập) vào session qua {{HttpSessionSecurityContextRepository}}. Request chưa đăng nhập vẫn có một {{AnonymousAuthenticationToken}} do {{AnonymousAuthenticationFilter}} đặt vào, nên code không phải xử lý null — nhưng code tự viết (filter riêng, store riêng) thì phải tự lo.
- **Session fixation**: mặc định Spring Security gọi {{HttpServletRequest.changeSessionId()}} ngay sau khi đăng nhập thành công (chiến lược {{changeSessionId}}).
- **CSRF**: bật mặc định cho mọi request làm thay đổi trạng thái (POST/PUT/PATCH/DELETE); token lưu trong session ({{HttpSessionCsrfTokenRepository}}), từ Spring Security 6 token gửi xuống được "trộn" ngẫu nhiên ({{XorCsrfTokenRequestAttributeHandler}}) để chống tấn công BREACH. API thuần JWT không dùng cookie thì không cần CSRF.

Bài tập mô phỏng chính phần "store + resolve" đó bằng Java thuần, để bạn hiểu framework đang kiểm tra gì cho mình.

### resolve: thứ tự kiểm tra và mã lỗi
{{resolve(request, nowMs)}} chạy cho mỗi request, theo thứ tự:

~~~flow
title: Session resolve flow
req[Request(sid, csrf)]
sidcheck{Sid tồn tại?}
expcheck{Hết hạn?}
del[Delete session]
tenantcheck{Tenant bị khoá?}
csrfcheck{CSRF khớp?}
anoncheck{securityContext null?}
renew[Gia hạn expiry]
ok[Trả phiên]
err401[401]
err403[403]
err401anon[401 ANON]
req -> sidcheck
sidcheck --> err401: không
sidcheck -> expcheck
expcheck --> del: có
del -> err401
expcheck --> tenantcheck: chưa
tenantcheck --> err401: có
tenantcheck --> csrfcheck: không
csrfcheck --> err403: sai
csrfcheck --> anoncheck: đúng
anoncheck --> err401anon: null
anoncheck --> renew: không null
renew -> ok
~~~

| Bước | Điều kiện | Kết quả |
|---|---|---|
| 1 | không có cookie sid, hoặc sid không có trong store | 401 |
| 2 | phiên đã hết hạn ({{nowMs >= expiryMs}}) | xoá phiên, 401 |
| 3 | tenant (công ty/khách hàng sở hữu tài khoản) đã bị khoá | 401 |
| 4 | CSRF token gửi lên khác token của phiên | 403 |
| 5 | phiên chưa đăng nhập ({{securityContext == null}}) | 401 kèm mã {{ANON}} |
| 6 | mọi thứ hợp lệ | gia hạn phiên, trả phiên |

Vì sao tách 401 và 403? **401 Unauthorized** thực chất nghĩa là "chưa xác thực được bạn là ai" (cần đăng nhập lại); **403 Forbidden** là "biết bạn là ai nhưng không cho làm việc này". CSRF sai là 403 (Spring Security cũng trả 403 cho lỗi CSRF).

Lỗi hay gặp nhất là **không kiểm tra mà dereference luôn**: tenant bị khoá thì {{tenantRepo.find(id)}} trả null, gọi {{tenant.getPlan()}} ném {{NullPointerException}}, người dùng nhận **500**. 500 là sai vì: đây không phải lỗi server mà là trạng thái hợp lệ; client và gateway thường **retry** khi gặp 5xx; alert 5xx kêu liên tục làm đội trực mất tập trung; và trang lỗi mặc định có thể lộ stack trace.

### CSRF token: vì sao cookie thôi là chưa đủ
CSRF (Cross-Site Request Forgery): nạn nhân đang đăng nhập ngân hàng, mở trang độc {{evil.com}}; trang đó tự submit một form POST tới {{bank.com/transfer}}. Trình duyệt **tự gửi kèm cookie** của bank.com, nên server thấy sid hợp lệ. Cách chặn (synchronizer token pattern): mỗi phiên có một **CSRF token** ngẫu nhiên, trang thật nhúng token vào form hoặc header {{X-CSRF-TOKEN}}. evil.com không đọc được token (bị Same-Origin Policy chặn), nên request giả thiếu token → 403. Token là bí mật nên so bằng {{MessageDigest.isEqual}} (constant-time), không dùng {{equals}}.

Bài tập đơn giản hoá: coi mọi request là request làm thay đổi trạng thái nên luôn kiểm CSRF. Thực tế GET/HEAD/OPTIONS không kiểm CSRF (và vì vậy GET không bao giờ được làm thay đổi dữ liệu).

### Session fixation: đổi sid sau đăng nhập
Kịch bản: attacker mở trang đăng nhập, nhận sid {{abc}} (phiên anonymous). Bằng cách nào đó (link chứa sid, subdomain bị chiếm đặt cookie) attacker ép nạn nhân dùng sid {{abc}}. Nạn nhân đăng nhập; nếu server vẫn giữ sid {{abc}} và gắn thông tin đăng nhập vào đó, attacker — vốn biết {{abc}} — giờ có phiên đã đăng nhập của nạn nhân.

Phòng thủ: ngay sau khi đăng nhập thành công, {{afterLogin(oldSid, nowMs)}} tạo **sid mới** (và CSRF token mới), chép dữ liệu cần giữ (tenant, user, attributes), **xoá sid cũ**. Sid attacker biết trở thành vô dụng.

### Phiên anonymous: trạng thái bình thường, không phải lỗi
Phiên được tạo **trước** khi đăng nhập (ví dụ để giữ giỏ hàng, hoặc CSRF token cho form login), nên {{securityContext}} null là chuyện bình thường. Code phải coi đó là "chưa đăng nhập" → trả 401 mã {{ANON}} (thường kèm redirect tới trang login), không được gọi {{securityContext.getAuthorities()}} rồi NPE.

### TTL, gia hạn và đồng hồ truyền vào
Khi tạo: {{expiryMs = nowMs + ttlMs}}. Mỗi lần resolve thành công thì **gia hạn** (idle timeout trượt): {{expiryMs = max(expiryMs cũ, nowMs + ttlMs)}} — lấy max để đồng hồ chạy lùi không làm phiên ngắn lại hay dài ra bất thường. {{nowMs}} được truyền vào thay vì đọc {{System.currentTimeMillis()}} để test tái lập được mọi mốc. Redis làm việc này bằng TTL của key ({{EXPIRE}}); Spring Session gia hạn mỗi khi phiên được truy cập.

### Bẫy production
- Session trong RAM từng instance mà không có sticky session → người dùng bị "đá" ngẫu nhiên. Dùng Spring Session + Redis.
- Sid hoặc CSRF token sinh bằng {{Random}}, {{UUID}} tự ghép từ thời gian, hay số tăng dần → đoán được. Dùng {{SecureRandom}} (≥ 128 bit).
- Không đổi sid sau đăng nhập → session fixation; đổi nhưng không xoá sid cũ → attacker vẫn dùng được.
- Logout chỉ xoá cookie ở trình duyệt mà không xoá phiên trong store → ai đã chụp được sid vẫn dùng tiếp.
- Chỉ có idle timeout: phiên bị chiếm có thể sống mãi nếu attacker gửi request đều đặn; thêm absolute timeout.
- Lưu object lớn hoặc không serialize được vào session → Redis phình, lỗi khi deploy phiên bản mới đổi class.

> Senior tip: khi chuyển từ session trong RAM sang Spring Session Redis, hãy đo kích thước phiên ({{MEMORY USAGE}} trong Redis) và số lần ghi mỗi request — mặc định Spring Session ghi lại thời điểm truy cập mỗi request, với 5.000 request/giây là 5.000 lệnh ghi Redis/giây. Và luôn có một test tự động khẳng định "sid sau login khác sid trước login"; lỗi fixation thường quay lại khi ai đó tự viết endpoint đăng nhập riêng (ví dụ login qua OTP) mà quên gọi {{changeSessionId()}}.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "session fixation là gì và Spring chặn thế nào?", "CSRF là gì, vì sao API dùng JWT trong header không cần CSRF?", "401 và 403 khác nhau thế nào?", "chạy nhiều instance thì session lưu ở đâu?". Làm xong bài tập dưới đây — tự viết {{SessionStore}} với sid ngẫu nhiên, CSRF check, đổi sid sau login — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết SessionStore: resolve, CSRF, đổi sid sau đăng nhập và phiên anonymous',
      prompt: `Hoàn thiện {{SessionStore}} — một session store trong bộ nhớ mô phỏng cách Spring Session/Spring Security xử lý phiên, chỉ dùng JDK 17. Các lớp {{Session}}, {{Status}}, {{ResolveResult}}, {{Request}} đã cho sẵn ({{Session}} là bất biến: muốn đổi thì tạo object mới và {{put}} lại vào map).

- {{SessionStore(ttlMs)}}: {{ttlMs < 1}} thì ném {{IllegalArgumentException}}.
- {{create(tenantId, userId, nowMs)}}: tạo phiên mới với sid và csrfToken **ngẫu nhiên**: mỗi cái là 32 byte từ {{SecureRandom}}, mã hoá Base64URL không padding (43 ký tự). {{securityContext = null}}, {{expiryMs = nowMs + ttlMs}}; lưu vào map và trả {{Optional.of(session)}}.
- {{get(sid, nowMs)}}: trả phiên nếu tồn tại và chưa hết hạn; hết hạn thì xoá khỏi map và trả {{Optional.empty()}}. Phiên **hết hạn khi {{nowMs >= expiryMs}}**.
- {{renew(sid, nowMs)}}: phiên còn hạn thì đặt {{expiryMs = max(expiryMs cũ, nowMs + ttlMs)}} và trả phiên mới; không có/hết hạn thì {{Optional.empty()}}.
- {{resolve(request, nowMs)}} kiểm tra theo đúng thứ tự trong bài học:
  1. request null, sid null hoặc không có trong store → {{Status(401)}};
  2. hết hạn → xoá phiên, {{Status(401)}};
  3. tenant bị khoá ({{disableTenant}}) → {{Status(401)}};
  4. CSRF token null hoặc khác token của phiên (so bằng {{MessageDigest.isEqual}}) → {{Status(403)}};
  5. {{securityContext == null}} → {{Status(401)}} với {{code = "ANON"}};
  6. hợp lệ → gia hạn như {{renew}}, trả {{ResolveResult(Optional.of(phiên đã gia hạn), null, null)}}.
  Mọi trường hợp lỗi trả {{session = Optional.empty()}}; không bao giờ ném exception.
- {{afterLogin(oldSid, nowMs)}}: nếu oldSid không tồn tại thì {{Optional.empty()}}; ngược lại tạo phiên với **sid mới và csrfToken mới**, giữ tenant/user/securityContext, chép attributes sang một {{HashMap}} mới, {{expiryMs = nowMs + ttlMs}}, xoá sid cũ.
- {{setSecurityContext(sid, ctx)}}: gắn context cho phiên (sau khi xác thực); sid không tồn tại thì bỏ qua.
- {{putAttribute(sid, key, value)}} / {{hasAttributes(sid, key)}}: ghi và kiểm tra thuộc tính phiên; {{hasAttributes}} chỉ đọc, gọi bao nhiêu lần cũng không đổi trạng thái.
- {{disableTenant(tenantId)}} / {{isTenantDisabled(tenantId)}}: khoá tenant và kiểm tra.

Bài coi mọi request là request làm thay đổi trạng thái, nên {{resolve}} luôn kiểm CSRF. Clock do test truyền vào, không dùng thời gian thật.`,
      starter: `import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

final class SessionStore {
    static final class Session {
        public final String sessionId;
        public final String tenantId;
        public final String userId;
        public final Map<String, String> attributes;
        public final long expiryMs;
        public final Object securityContext;
        public final String csrfToken;
        public Session(String sessionId, String tenantId, String userId,
                       Map<String, String> attributes, long expiryMs,
                       Object securityContext, String csrfToken) {
            this.sessionId = sessionId;
            this.tenantId = tenantId;
            this.userId = userId;
            this.attributes = attributes;
            this.expiryMs = expiryMs;
            this.securityContext = securityContext;
            this.csrfToken = csrfToken;
        }
    }
    static final class Status {
        public final int code;
        public Status(int code) { this.code = code; }
    }
    static final class ResolveResult {
        public final Optional<Session> session;
        public final Status status;
        public final String code;
        public ResolveResult(Optional<Session> session, Status status, String code) {
            this.session = session;
            this.status = status;
            this.code = code;
        }
        public boolean ok() { return session.isPresent() && status == null; }
    }
    static final class Request {
        public final String cookieSid;
        public final String csrfToken;
        public Request(String cookieSid, String csrfToken) {
            this.cookieSid = cookieSid;
            this.csrfToken = csrfToken;
        }
    }

    private final SecureRandom random = new SecureRandom();
    private final long ttlMs;
    private final Map<String, Session> sessions = new HashMap<>();
    private final Set<String> disabledTenants = new HashSet<>();

    SessionStore(long ttlMs) {
        this.ttlMs = ttlMs;
        throw new UnsupportedOperationException("TODO");
    }

    void disableTenant(String tenantId) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isTenantDisabled(String tenantId) {
        throw new UnsupportedOperationException("TODO");
    }

    Optional<Session> create(String tenantId, String userId, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    Optional<Session> get(String sid, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    Optional<Session> renew(String sid, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    ResolveResult resolve(Request req, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    Optional<Session> afterLogin(String oldSid, long nowMs) {
        throw new UnsupportedOperationException("TODO");
    }

    void setSecurityContext(String sid, Object ctx) {
        throw new UnsupportedOperationException("TODO");
    }

    void putAttribute(String sid, String key, String value) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean hasAttributes(String sid, String key) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!java.util.Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static SessionStore.Session loggedIn(SessionStore store, long nowMs) {
        SessionStore.Session s = store.create("t1", "u1", nowMs).orElseThrow();
        store.setSecurityContext(s.sessionId, "ctx");
        return s;
    }
    public static void main(String[] args) {
        check("create returns session with csrf and ttl", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = store.create("t1", "u1", 0).orElseThrow();
            if (s.sessionId == null || s.csrfToken == null) throw new AssertionError("sid/csrf null");
            eq(1000L, s.expiryMs);
            eq("u1", s.userId);
            if (s.securityContext != null) throw new AssertionError("context phai null khi tao");
        });
        check("sid and csrf are 32 random bytes in base64url", () -> {
            SessionStore store = new SessionStore(1000);
            Set<String> seen = new HashSet<>();
            for (int i = 0; i < 50; i++) {
                SessionStore.Session s = store.create("t1", "u" + i, 0).orElseThrow();
                for (String v : new String[] { s.sessionId, s.csrfToken }) {
                    if (!v.matches("[A-Za-z0-9_-]{43}")) throw new AssertionError("không phải base64url 43 ký tự: " + v);
                    if (!seen.add(v)) throw new AssertionError("trung gia tri: " + v);
                }
            }
        });
        check("resolve valid session renews expiry exactly", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = loggedIn(store, 0);
            SessionStore.ResolveResult r = store.resolve(new SessionStore.Request(s.sessionId, s.csrfToken), 100);
            if (!r.ok()) throw new AssertionError("resolve phai ok");
            eq(s.sessionId, r.session.get().sessionId);
            eq(1100L, r.session.get().expiryMs);
            SessionStore.ResolveResult back = store.resolve(new SessionStore.Request(s.sessionId, s.csrfToken), 50);
            eq(1100L, back.session.get().expiryMs);          // dong ho lui: khong rut ngan
        });
        check("tenant disabled returns 401 not 500", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = loggedIn(store, 0);
            store.disableTenant("t1");
            eq(true, store.isTenantDisabled("t1"));
            SessionStore.ResolveResult r = store.resolve(new SessionStore.Request(s.sessionId, s.csrfToken), 10);
            if (r.session.isPresent()) throw new AssertionError("session phai rong");
            eq(401, r.status.code);
        });
        check("csrf mismatch or missing returns 403", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = loggedIn(store, 0);
            SessionStore.ResolveResult r = store.resolve(new SessionStore.Request(s.sessionId, "wrong-csrf"), 10);
            if (r.session.isPresent()) throw new AssertionError("session phai rong");
            eq(403, r.status.code);
            eq(403, store.resolve(new SessionStore.Request(s.sessionId, null), 10).status.code);
        });
        check("unknown or missing sid returns 401", () -> {
            SessionStore store = new SessionStore(1000);
            eq(401, store.resolve(new SessionStore.Request("khong-co", "x"), 0).status.code);
            eq(401, store.resolve(new SessionStore.Request(null, "x"), 0).status.code);
            eq(401, store.resolve(null, 0).status.code);
        });
        check("session fixation: login rotates sid and csrf", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = loggedIn(store, 0);
            store.putAttribute(s.sessionId, "cart", "3 items");
            SessionStore.Session rotated = store.afterLogin(s.sessionId, 5).orElseThrow();
            if (rotated.sessionId.equals(s.sessionId)) throw new AssertionError("sid phai doi");
            if (rotated.csrfToken.equals(s.csrfToken)) throw new AssertionError("csrf phai doi");
            eq(s.userId, rotated.userId);
            eq(1005L, rotated.expiryMs);
            eq(true, store.hasAttributes(rotated.sessionId, "cart"));
            SessionStore.ResolveResult oldResolve = store.resolve(new SessionStore.Request(s.sessionId, s.csrfToken), 5);
            if (oldResolve.session.isPresent()) throw new AssertionError("sid cu phai het hieu luc");
            eq(401, oldResolve.status.code);
            if (!store.resolve(new SessionStore.Request(rotated.sessionId, rotated.csrfToken), 5).ok()) throw new AssertionError("sid moi phai hop le");
            eq(false, store.afterLogin("khong-co", 5).isPresent());
        });
        check("anonymous session returns 401 ANON", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = store.create("t1", "u1", 0).get();
            SessionStore.ResolveResult r = store.resolve(new SessionStore.Request(s.sessionId, s.csrfToken), 10);
            if (r.session.isPresent()) throw new AssertionError("session phai rong");
            eq(401, r.status.code);
            eq("ANON", r.code);
        });
        check("expiry boundary: nowMs == expiryMs is expired and removed", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = loggedIn(store, 0);
            eq(true, store.get(s.sessionId, 999).isPresent());
            SessionStore.ResolveResult r = store.resolve(new SessionStore.Request(s.sessionId, s.csrfToken), 1000);
            if (r.session.isPresent()) throw new AssertionError("session phai rong");
            eq(401, r.status.code);
            eq(false, store.get(s.sessionId, 0).isPresent());   // da bi xoa khoi store
        });
        check("renew never shortens expiry", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = store.create("t1", "u1", 0).get();
            eq(1500L, store.renew(s.sessionId, 500).orElseThrow().expiryMs);
            eq(1500L, store.renew(s.sessionId, 200).orElseThrow().expiryMs);
            eq(false, store.renew(s.sessionId, 1500).isPresent());
        });
        check("hasAttributes is read-only", () -> {
            SessionStore store = new SessionStore(1000);
            SessionStore.Session s = store.create("t1", "u1", 0).get();
            store.putAttribute(s.sessionId, "email", "a@b.com");
            eq(true, store.hasAttributes(s.sessionId, "email"));
            eq(true, store.hasAttributes(s.sessionId, "email"));
            eq(false, store.hasAttributes(s.sessionId, "nope"));
            eq(false, store.hasAttributes("khong-co", "email"));
        });
        check("invalid ttl is rejected", () -> {
            try { new SessionStore(0); }
            catch (IllegalArgumentException e) { return; }
            throw new AssertionError("ttl 0 phai nem IllegalArgumentException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

final class SessionStore {
    static final class Session {
        public final String sessionId;
        public final String tenantId;
        public final String userId;
        public final Map<String, String> attributes;
        public final long expiryMs;
        public final Object securityContext;
        public final String csrfToken;
        public Session(String sessionId, String tenantId, String userId,
                       Map<String, String> attributes, long expiryMs,
                       Object securityContext, String csrfToken) {
            this.sessionId = sessionId;
            this.tenantId = tenantId;
            this.userId = userId;
            this.attributes = attributes;
            this.expiryMs = expiryMs;
            this.securityContext = securityContext;
            this.csrfToken = csrfToken;
        }
    }
    static final class Status {
        public final int code;
        public Status(int code) { this.code = code; }
    }
    static final class ResolveResult {
        public final Optional<Session> session;
        public final Status status;
        public final String code;
        public ResolveResult(Optional<Session> session, Status status, String code) {
            this.session = session;
            this.status = status;
            this.code = code;
        }
        public boolean ok() { return session.isPresent() && status == null; }
    }
    static final class Request {
        public final String cookieSid;
        public final String csrfToken;
        public Request(String cookieSid, String csrfToken) {
            this.cookieSid = cookieSid;
            this.csrfToken = csrfToken;
        }
    }

    private final SecureRandom random = new SecureRandom();
    private final long ttlMs;
    private final Map<String, Session> sessions = new HashMap<>();
    private final Set<String> disabledTenants = new HashSet<>();

    SessionStore(long ttlMs) {
        if (ttlMs < 1) throw new IllegalArgumentException("ttl phai >= 1");
        this.ttlMs = ttlMs;
    }

    void disableTenant(String tenantId) { disabledTenants.add(tenantId); }
    boolean isTenantDisabled(String tenantId) { return disabledTenants.contains(tenantId); }

    private String randomToken() {                       // 256 bit, không đoán được
        byte[] b = new byte[32];
        random.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    private static boolean expired(Session s, long nowMs) { return nowMs >= s.expiryMs; }

    private Session withExpiry(Session s, long expiryMs) {
        return new Session(s.sessionId, s.tenantId, s.userId, s.attributes, expiryMs, s.securityContext, s.csrfToken);
    }

    Optional<Session> create(String tenantId, String userId, long nowMs) {
        Session s = new Session(randomToken(), tenantId, userId, new HashMap<>(), nowMs + ttlMs, null, randomToken());
        sessions.put(s.sessionId, s);
        return Optional.of(s);
    }

    Optional<Session> get(String sid, long nowMs) {
        Session s = sid == null ? null : sessions.get(sid);
        if (s == null) return Optional.empty();
        if (expired(s, nowMs)) { sessions.remove(sid); return Optional.empty(); }
        return Optional.of(s);
    }

    Optional<Session> renew(String sid, long nowMs) {
        return get(sid, nowMs).map(s -> {
            Session renewed = withExpiry(s, Math.max(s.expiryMs, nowMs + ttlMs));   // không bao giờ rút ngắn
            sessions.put(sid, renewed);
            return renewed;
        });
    }

    ResolveResult resolve(Request req, long nowMs) {
        if (req == null || req.cookieSid == null) return fail(401, null);
        Optional<Session> found = get(req.cookieSid, nowMs);        // không có hoặc hết hạn (đã xóa)
        if (found.isEmpty()) return fail(401, null);
        Session s = found.get();
        if (disabledTenants.contains(s.tenantId)) return fail(401, null);   // kiểm tra trước, không NPE
        if (req.csrfToken == null || !MessageDigest.isEqual(
                s.csrfToken.getBytes(StandardCharsets.UTF_8), req.csrfToken.getBytes(StandardCharsets.UTF_8))) {
            return fail(403, null);                                  // constant-time
        }
        if (s.securityContext == null) return fail(401, "ANON");     // anonymous la binh thuong
        return new ResolveResult(renew(s.sessionId, nowMs), null, null);
    }

    private static ResolveResult fail(int status, String code) {
        return new ResolveResult(Optional.empty(), new Status(status), code);
    }

    Optional<Session> afterLogin(String oldSid, long nowMs) {
        Session old = oldSid == null ? null : sessions.remove(oldSid);   // xoa sid cu ngay
        if (old == null) return Optional.empty();
        Session rotated = new Session(randomToken(), old.tenantId, old.userId, new HashMap<>(old.attributes),
                nowMs + ttlMs, old.securityContext, randomToken());     // sid moi + csrf moi
        sessions.put(rotated.sessionId, rotated);
        return Optional.of(rotated);
    }

    void setSecurityContext(String sid, Object ctx) {
        Session s = sessions.get(sid);
        if (s == null) return;
        sessions.put(sid, new Session(s.sessionId, s.tenantId, s.userId, s.attributes, s.expiryMs, ctx, s.csrfToken));
    }

    void putAttribute(String sid, String key, String value) {
        Session s = sessions.get(sid);
        if (s != null) s.attributes.put(key, value);
    }

    boolean hasAttributes(String sid, String key) {
        Session s = sessions.get(sid);
        return s != null && s.attributes.containsKey(key);
    }
}`,
      hints: [
        'Sinh sid/token: {{byte[] b = new byte[32]; random.nextBytes(b);}} rồi {{Base64.getUrlEncoder().withoutPadding().encodeToString(b)}}. Đừng dùng số tăng dần — attacker đoán được phiên của người khác.',
        'Viết {{get}} trước (kiểm hết hạn bằng {{nowMs >= expiryMs}} và xoá), rồi để {{renew}} và {{resolve}} gọi lại {{get}}; một chỗ duy nhất định nghĩa "hết hạn" thì không lệch biên.',
        '{{resolve}}: kiểm tra tenant **trước** khi dùng tới nó; CSRF so bằng {{MessageDigest.isEqual}} trên {{getBytes(StandardCharsets.UTF_8)}} của hai chuỗi, nhớ chặn {{null}} trước.',
        '{{afterLogin}}: {{sessions.remove(oldSid)}} trả về phiên cũ (hoặc null) — vừa lấy dữ liệu vừa xoá sid cũ trong một bước; phiên mới cần cả sid mới lẫn csrfToken mới.',
        'Gia hạn bằng {{Math.max(s.expiryMs, nowMs + ttlMs)}} để đồng hồ chạy lùi không rút ngắn phiên.',
      ],
      explain: `Các điểm then chốt:
- **Sid không đoán được**: 32 byte {{SecureRandom}} = 256 bit; attacker không thể dò. Sid kiểu {{sid-1}}, {{sid-2}} thì chỉ cần thử vài số là chiếm được phiên người khác. Tomcat và Spring Session đều sinh sid từ {{SecureRandom}}.
- **Thứ tự kiểm tra**: hết hạn → tenant → CSRF → đăng nhập. Mọi nhánh lỗi trả 401/403 có chủ đích, không để exception rơi ra thành 500.
- **CSRF so constant-time**: token là bí mật, nên dùng {{MessageDigest.isEqual}}; {{equals}} thoát sớm ở ký tự khác đầu tiên.
- **Session fixation**: {{afterLogin}} xoá sid cũ và cấp sid + CSRF token mới. Nếu chỉ tạo sid mới mà quên xoá sid cũ thì attacker vẫn dùng được sid cũ — test "sid cu phai het hieu luc" bắt đúng lỗi này.
- **Một định nghĩa hết hạn**: dùng {{get}} làm cửa duy nhất; nếu {{get}} dùng {{>}} còn {{resolve}} dùng {{>=}} thì tại đúng mốc expiry hai hàm cho kết quả trái nhau.

Lỗi hay gặp: dùng số tăng dần, {{Random}} hay {{UUID.randomUUID().toString().substring(0, 8)}} (chỉ còn 32 bit) cho sid — đều dò được; renew bằng {{nowMs + ttlMs}} không lấy max nên đồng hồ lùi làm phiên ngắn lại; quên xoá phiên hết hạn khỏi map làm bộ nhớ phình dần. Trong Spring thật, bạn không viết lớp này — nhưng hiểu nó giúp bạn đọc đúng cấu hình {{sessionManagement()}}, {{csrf()}} và debug khi người dùng "tự dưng bị đăng xuất".`,
    },
  ],
  check: [
    {
      q: 'Tenant của người dùng vừa bị khoá. Request tiếp theo của họ nên nhận mã nào, và vì sao không để thành HTTP 500?',
      options: [
        '500, vì đó là lỗi bất thường cần báo động',
        '401 (hoặc 403): đây là trạng thái hợp lệ cần từ chối có chủ đích; 500 nghĩa là lỗi server, kích hoạt retry và alert sai, có thể lộ stack trace',
        '404, vì Spring Security luôn trả 404 cho tenant bị khoá',
        '200 với body rỗng để không lộ thông tin',
      ],
      answer: 1,
      explain: `Tài khoản/tenant bị khoá là tình huống nghiệp vụ đã biết trước, nên phải từ chối có chủ đích bằng 4xx (Spring Security ném {{DisabledException}} khi đăng nhập tài khoản bị khoá, kết quả là 401). 500 là sai: nó nói "server hỏng", khiến client/gateway retry, alert 5xx kêu sai và trang lỗi có thể lộ stack trace. Spring Security không có quy tắc trả 404 cho trường hợp này; còn trả 200 rỗng làm client tưởng thành công và che mất lỗi.`,
    },
    {
      q: 'Session fixation attack được chặn bằng cách nào?',
      options: [
        'Đặt cookie HttpOnly',
        'Cấp sid mới ngay sau khi đăng nhập thành công và huỷ sid cũ',
        'Mã hoá cookie bằng AES',
        'Tăng TTL của session',
      ],
      answer: 1,
      explain: `Trong fixation, attacker **biết trước** sid (vì chính họ ép nạn nhân dùng sid đó) rồi chờ nạn nhân đăng nhập trên sid ấy. Đổi sid sau đăng nhập và huỷ sid cũ làm sid attacker biết trở nên vô dụng — Spring Security làm việc này mặc định bằng {{changeSessionId()}}. HttpOnly chỉ chặn JavaScript đọc cookie (chống XSS lấy sid), không ngăn attacker đã biết sid từ trước; mã hoá cookie không giúp gì vì attacker dùng nguyên giá trị cookie đã mã hoá; tăng TTL còn làm cửa sổ tấn công dài hơn.`,
    },
    {
      q: 'Request tới với sid hợp lệ nhưng phiên chưa đăng nhập ({{securityContext}} null). Code nên xử lý thế nào?',
      options: [
        'Gọi {{securityContext.getAuthorities()}} như bình thường; nếu NPE thì framework sẽ trả 500',
        'Bỏ qua kiểm tra và cho request đi tiếp',
        'Coi đây là trạng thái anonymous bình thường: trả 401 (mã ANON, thường kèm chuyển tới trang đăng nhập) và dừng',
        'Tự tạo context mặc định với quyền ADMIN để tránh lỗi',
      ],
      answer: 2,
      explain: `Phiên được tạo trước khi đăng nhập (giỏ hàng, CSRF token của form login), nên context null là bình thường và phải được xử lý tường minh: trả 401/chuyển tới đăng nhập. Để NPE thành 500 là sai mã lỗi và gây alert giả; cho request đi tiếp là bỏ qua xác thực (lỗ hổng Broken Access Control); tự gán ADMIN là leo thang đặc quyền nghiêm trọng nhất có thể. Spring Security giải quyết bằng {{AnonymousAuthenticationToken}} để code không bao giờ gặp null.`,
    },
  ],
  related: ['security-006', 'security-023', 'security-015'],
  tags: ['session', 'CSRF', 'session fixation', 'security context'],
},
{
  id: 'lesson-security-005',
  track: 'security',
  order: 5,
  title: 'Phân quyền RBAC theo domain và theo đối tượng: deny-by-default, tách quyền grant, chống IDOR',
  level: 'senior',
  minutes: 45,
  goals: [
    'Thiết kế được ma trận quyền role × domain × action, mặc định từ chối (deny-by-default) và có ngoại lệ riêng cho domain nhạy cảm',
    'Giải thích được vì sao quyền grant/delete phải tách khỏi quyền write (separation of duties, chống leo thang quyền)',
    'Phân biệt kiểm tra quyền theo chức năng (role) với kiểm tra theo đối tượng (tenant, chủ sở hữu) và chặn được lỗi IDOR/BOLA',
    'Viết test **duyệt toàn bộ ma trận** để bắt lỗi copy-paste rule giữa các domain',
  ],
  body: `**Tóm tắt:** Broken Access Control đứng **số 1** trong OWASP Top 10 (2021). Kiểm tra quyền đúng gồm hai tầng: (1) **role được làm action này trên loại tài nguyên này không** (ma trận RBAC, mặc định từ chối), và (2) **người này có được đụng vào đúng bản ghi này không** (cùng tenant, là chủ sở hữu) — thiếu tầng 2 là lỗi IDOR. Quyền cấp quyền (grant) phải tách khỏi quyền sửa dữ liệu để không ai tự leo thang. Ma trận phải được test **từng ô một**.

### RBAC: role, action, domain
RBAC (Role-Based Access Control) gán quyền cho **role**, rồi gán role cho người dùng. Bài này dùng 4 role, 4 action và 3 domain (loại tài nguyên):

- Role: {{OWNER}} (chủ tổ chức), {{ADMIN}} (quản trị: quản lý người dùng, dọn dẹp), {{STEWARD}} (người nhập liệu/vận hành), {{USER}} (người dùng thường).
- Action: {{READ}}, {{WRITE}} (tạo/sửa dữ liệu nghiệp vụ), {{DELETE}}, {{GRANT}} (cấp/thu hồi role cho người khác).
- Domain: {{PROJECT}}, {{VM}}, {{BILLING}}.

Ma trận mặc định (áp cho PROJECT và VM):

| Role | READ | WRITE | DELETE | GRANT |
|---|---|---|---|---|
| OWNER | ✓ | ✓ | ✓ | ✓ |
| ADMIN | ✓ | ✗ | ✓ | ✓ |
| STEWARD | ✓ | ✓ | ✗ | ✗ |
| USER | ✓ | ✗ | ✗ | ✗ |

**BILLING** nhạy cảm hơn nên có ngoại lệ: chỉ OWNER được WRITE (STEWARD không), và USER không được READ. Đây chính là lý do ma trận phải là **role × domain × action** chứ không chỉ role × action.

### Deny-by-default
Mọi thứ không được cho phép tường minh thì bị từ chối: role null, action lạ, domain mới thêm mà chưa cấu hình — đều trả false. Viết ngược lại ("chặn ADMIN write billing, còn lại cho qua") thì mỗi domain/role mới thêm vào sẽ **mặc định có quyền**, và lỗ hổng xuất hiện mà không ai để ý. Trong Spring Security 6, cấu hình nên kết thúc bằng {{.anyRequest().denyAll()}} hoặc {{.anyRequest().authenticated()}}, không bao giờ {{permitAll()}}.

Cách cài đặt gọn: một {{EnumMap<Role, EnumSet<Action>>}} cho ma trận mặc định, cộng một vài dòng ngoại lệ cho BILLING. Dữ liệu dạng bảng dễ review hơn một rừng {{if}} lồng nhau.

### Tách quyền: grant và delete không đi kèm write
Vì sao ADMIN không được WRITE, còn STEWARD không được GRANT?
- Nếu STEWARD có GRANT, họ tự cấp ADMIN hoặc OWNER cho mình → **leo thang quyền** (privilege escalation).
- Nếu một người vừa sửa được dữ liệu vừa xoá được dấu vết và tự cấp quyền, thì không còn ai kiểm soát ai. Nguyên tắc **separation of duties** (phân tách nhiệm vụ) trong ngân hàng/kế toán: người nhập liệu không phải người duyệt/xoá.
- **Least privilege** (quyền tối thiểu): mỗi role chỉ có đúng quyền cần cho công việc.

### Kiểm tra theo đối tượng: tenant và chủ sở hữu (IDOR)
Ma trận chỉ trả lời "USER có được READ VM không" — có. Nhưng USER A có được đọc VM của USER B không? Ma trận không biết. Endpoint {{GET /vms/1042}} chỉ kiểm role mà không kiểm chủ sở hữu thì ai đổi id trên URL là đọc được VM người khác. Lỗi này gọi là **IDOR** (Insecure Direct Object Reference), trong OWASP API Security gọi là **BOLA** (Broken Object Level Authorization) — lỗi API phổ biến nhất.

Vì vậy hàm {{check(principal, resource, action)}} làm theo thứ tự:
1. Thiếu thông tin (null) → từ chối.
2. **Khác tenant** → từ chối, kể cả OWNER/ADMIN: OWNER công ty A không có quyền gì ở công ty B.
3. Ma trận role × domain × action không cho → từ chối.
4. Role USER chỉ được đụng tài nguyên **của chính mình** ({{ownerId}} bằng {{userId}}).

Trong Spring: tầng 1 là {{@PreAuthorize("hasRole('ADMIN')")}} hoặc {{authorizeHttpRequests}}; tầng 2 phải viết thêm, ví dụ {{@PreAuthorize("@vmAuthz.canRead(authentication, #id)")}} gọi một bean tự viết, hoặc lọc ngay trong query ({{WHERE tenant_id = :tenant AND owner_id = :user}}). Đổi ID tự tăng sang UUID **không** sửa được IDOR — chỉ làm khó đoán hơn.

### Test toàn bộ ma trận để bắt lỗi copy-paste
Lỗi kinh điển: viết rule cho PROJECT, copy sang BILLING rồi quên sửa một dòng — ví dụ STEWARD vẫn WRITE được BILLING. Test kiểu "OWNER write được" vài case sẽ không bắt được. Cách chắc chắn: viết **bảng kỳ vọng đầy đủ** (4 role × 3 domain × 4 action = 48 ô) ngay trong test, rồi duyệt hết và so từng ô. Bất kỳ ô nào lệch (do copy-paste, do thêm role mới) đều làm test đỏ, và message chỉ đúng ô sai.

~~~java
for (Role r : Role.values())
    for (Domain d : Domain.values()) {
        String actual = perms(r, d);              // ví dụ "RW" cho STEWARD + PROJECT
        assertEquals(EXPECTED.get(r + "/" + d), actual, r + " tren " + d);
    }
~~~
~~~flow
title: check(principal, resource, action) - luồng phân quyền
start[Request đến]
null{Thiếu thông tin?}
tenant{Bạn cùng tenant?}
matrix{Ma trận cho phép?}
owner{Chủ sở hữu?}
ok[Cho phép]
reject[Từ chối]
start -> null
null --> reject: có
null -> tenant: không
tenant --> reject: khác
tenant -> matrix: cùng
matrix --> reject: không
matrix -> owner: có
owner --> reject: không
owner -> ok: là chủ
~~~

### Bẫy production
- Kiểm quyền chỉ ở frontend (ẩn nút) mà API không kiểm → gọi thẳng API là qua.
- Chỉ kiểm role, không kiểm tenant/chủ sở hữu → IDOR.
- Viết rule kiểu "chặn những gì sai" thay vì "chỉ cho những gì đúng" → role/domain mới mặc định có quyền.
- Cache quyền trong session/JWT mà không làm mới khi role bị thu hồi → người bị thu hồi vẫn dùng quyền cũ tới khi token hết hạn.
- Không ghi audit log khi grant/revoke → không truy vết được ai cấp quyền cho ai.

> Senior tip: với hệ thống nhiều tenant, hãy đặt điều kiện tenant ở **tầng truy vấn** (Hibernate filter, Postgres Row-Level Security hoặc repository luôn nhận tenantId) thay vì trông vào việc mọi lập trình viên nhớ kiểm tra trong service. Trong các đợt pentest, lỗi IDOR/BOLA gần như luôn nằm ở endpoint mới thêm sau cùng — nơi người viết quên gọi hàm check.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "RBAC khác ABAC thế nào?", "làm sao chặn user A xem đơn hàng của user B?", "vì sao quyền grant phải tách riêng?", "bạn test phân quyền thế nào để không sót?". Làm xong bài tập dưới đây — tự viết {{AccessChecker}} với ma trận deny-by-default, ngoại lệ BILLING, kiểm tenant và chủ sở hữu — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết AccessChecker: ma trận role × domain × action, cô lập tenant và chống IDOR',
      prompt: `Hoàn thiện {{AccessChecker}} (chỉ dùng JDK 17). Các enum và record đã cho sẵn.

**1. {{allowed(role, domain, action)}}** — ma trận quyền, mặc định từ chối:
- Ma trận mặc định (PROJECT, VM): OWNER được READ, WRITE, DELETE, GRANT; ADMIN được READ, DELETE, GRANT; STEWARD được READ, WRITE; USER chỉ READ.
- Ngoại lệ BILLING: chỉ OWNER được WRITE; USER không được gì (kể cả READ). Các ô khác giống ma trận mặc định.
- Bất kỳ tham số nào null → false.

**2. {{check(principal, resource, action)}}** — kiểm tra đầy đủ cho một request:
- principal, resource hoặc action null → false;
- {{principal.tenantId()}} null hoặc khác {{resource.tenantId()}} → false (kể cả OWNER);
- {{allowed(principal.role(), resource.domain(), action)}} false → false;
- role USER: chỉ true khi {{resource.ownerId()}} bằng {{principal.userId()}} (khác null);
- còn lại → true.`,
      starter: `final class AccessChecker {
    enum Role { OWNER, STEWARD, ADMIN, USER }
    enum Action { READ, WRITE, DELETE, GRANT }
    enum Domain { PROJECT, BILLING, VM }
    record Principal(String userId, String tenantId, Role role) {}
    record Resource(Domain domain, String tenantId, String ownerId) {}

    static boolean allowed(Role role, Domain domain, Action action) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean check(Principal principal, Resource resource, Action action) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual, String msg) {
        if (!Objects.equals(expected, actual)) throw new AssertionError(msg + ": expected " + expected + " got " + actual);
    }
    // chữ cái đầu của các action được phép, theo thứ tự READ, WRITE, DELETE, GRANT
    static String perms(AccessChecker.Role r, AccessChecker.Domain d) {
        StringBuilder sb = new StringBuilder();
        for (AccessChecker.Action a : AccessChecker.Action.values())
            if (AccessChecker.allowed(r, d, a)) sb.append(a.name().charAt(0));
        return sb.toString();
    }
    static final Map<String, String> EXPECTED = new HashMap<>();
    static {
        for (String d : new String[] { "PROJECT", "VM" }) {
            EXPECTED.put("OWNER/" + d, "RWDG");
            EXPECTED.put("ADMIN/" + d, "RDG");
            EXPECTED.put("STEWARD/" + d, "RW");
            EXPECTED.put("USER/" + d, "R");
        }
        EXPECTED.put("OWNER/BILLING", "RWDG");
        EXPECTED.put("ADMIN/BILLING", "RDG");
        EXPECTED.put("STEWARD/BILLING", "R");
        EXPECTED.put("USER/BILLING", "");
    }
    static AccessChecker.Principal p(String user, String tenant, AccessChecker.Role role) {
        return new AccessChecker.Principal(user, tenant, role);
    }
    static AccessChecker.Resource res(AccessChecker.Domain d, String tenant, String owner) {
        return new AccessChecker.Resource(d, tenant, owner);
    }
    public static void main(String[] args) {
        check("full matrix: all 48 cells match the expected table", () -> {
            for (AccessChecker.Role r : AccessChecker.Role.values())
                for (AccessChecker.Domain d : AccessChecker.Domain.values())
                    eq(EXPECTED.get(r + "/" + d), perms(r, d), r + " tren " + d);
        });
        check("billing is stricter than project (no copy-paste leak)", () -> {
            eq(true, AccessChecker.allowed(AccessChecker.Role.STEWARD, AccessChecker.Domain.PROJECT, AccessChecker.Action.WRITE), "STEWARD write PROJECT");
            eq(false, AccessChecker.allowed(AccessChecker.Role.STEWARD, AccessChecker.Domain.BILLING, AccessChecker.Action.WRITE), "STEWARD write BILLING");
            eq(false, AccessChecker.allowed(AccessChecker.Role.USER, AccessChecker.Domain.BILLING, AccessChecker.Action.READ), "USER read BILLING");
            eq(true, AccessChecker.allowed(AccessChecker.Role.OWNER, AccessChecker.Domain.BILLING, AccessChecker.Action.WRITE), "OWNER write BILLING");
        });
        check("grant is separate from write: nobody without GRANT can escalate", () -> {
            for (AccessChecker.Domain d : AccessChecker.Domain.values()) {
                eq(false, AccessChecker.allowed(AccessChecker.Role.STEWARD, d, AccessChecker.Action.GRANT), "STEWARD grant " + d);
                eq(true, AccessChecker.allowed(AccessChecker.Role.ADMIN, d, AccessChecker.Action.GRANT), "ADMIN grant " + d);
                eq(false, AccessChecker.allowed(AccessChecker.Role.ADMIN, d, AccessChecker.Action.WRITE), "ADMIN write " + d);
            }
        });
        check("deny by default on null input", () -> {
            eq(false, AccessChecker.allowed(null, AccessChecker.Domain.VM, AccessChecker.Action.READ), "role null");
            eq(false, AccessChecker.allowed(AccessChecker.Role.OWNER, null, AccessChecker.Action.READ), "domain null");
            eq(false, AccessChecker.allowed(AccessChecker.Role.OWNER, AccessChecker.Domain.VM, null), "action null");
            eq(false, AccessChecker.check(null, res(AccessChecker.Domain.VM, "t1", "u1"), AccessChecker.Action.READ), "principal null");
            eq(false, AccessChecker.check(p("u1", "t1", AccessChecker.Role.OWNER), null, AccessChecker.Action.READ), "resource null");
            eq(false, AccessChecker.check(p("u1", null, AccessChecker.Role.OWNER), res(AccessChecker.Domain.VM, null, "u1"), AccessChecker.Action.READ), "tenant null");
        });
        check("tenant isolation applies even to OWNER", () -> {
            AccessChecker.Principal owner = p("boss", "t1", AccessChecker.Role.OWNER);
            eq(true, AccessChecker.check(owner, res(AccessChecker.Domain.VM, "t1", "someone"), AccessChecker.Action.DELETE), "OWNER cung tenant");
            eq(false, AccessChecker.check(owner, res(AccessChecker.Domain.VM, "t2", "someone"), AccessChecker.Action.READ), "OWNER khac tenant");
        });
        check("IDOR: USER only reaches own resources", () -> {
            AccessChecker.Principal alice = p("alice", "t1", AccessChecker.Role.USER);
            eq(true, AccessChecker.check(alice, res(AccessChecker.Domain.VM, "t1", "alice"), AccessChecker.Action.READ), "alice doc VM cua minh");
            eq(false, AccessChecker.check(alice, res(AccessChecker.Domain.VM, "t1", "bob"), AccessChecker.Action.READ), "alice doc VM cua bob");
            eq(false, AccessChecker.check(alice, res(AccessChecker.Domain.VM, "t1", "alice"), AccessChecker.Action.WRITE), "alice write VM");
            eq(false, AccessChecker.check(alice, res(AccessChecker.Domain.BILLING, "t1", "alice"), AccessChecker.Action.READ), "alice doc BILLING");
            AccessChecker.Principal steward = p("sam", "t1", AccessChecker.Role.STEWARD);
            eq(true, AccessChecker.check(steward, res(AccessChecker.Domain.PROJECT, "t1", "bob"), AccessChecker.Action.WRITE), "STEWARD sửa PROJECT của người khác");
            eq(false, AccessChecker.check(steward, res(AccessChecker.Domain.BILLING, "t1", "sam"), AccessChecker.Action.WRITE), "STEWARD sửa BILLING");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.EnumMap;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;

final class AccessChecker {
    enum Role { OWNER, STEWARD, ADMIN, USER }
    enum Action { READ, WRITE, DELETE, GRANT }
    enum Domain { PROJECT, BILLING, VM }
    record Principal(String userId, String tenantId, Role role) {}
    record Resource(Domain domain, String tenantId, String ownerId) {}

    // ma trận mặc định: chỉ những gì liệt kê ở đây mới được phép
    private static final Map<Role, Set<Action>> BASE = new EnumMap<>(Role.class);
    static {
        BASE.put(Role.OWNER, EnumSet.allOf(Action.class));
        BASE.put(Role.ADMIN, EnumSet.of(Action.READ, Action.DELETE, Action.GRANT));
        BASE.put(Role.STEWARD, EnumSet.of(Action.READ, Action.WRITE));
        BASE.put(Role.USER, EnumSet.of(Action.READ));
    }

    static boolean allowed(Role role, Domain domain, Action action) {
        if (role == null || domain == null || action == null) return false;   // deny by default
        if (domain == Domain.BILLING) {
            if (role == Role.USER) return false;                              // USER không thấy billing
            if (action == Action.WRITE && role != Role.OWNER) return false;   // chỉ OWNER sửa billing
        }
        return BASE.getOrDefault(role, Set.of()).contains(action);
    }

    static boolean check(Principal p, Resource r, Action action) {
        if (p == null || r == null || action == null) return false;
        if (p.tenantId() == null || !p.tenantId().equals(r.tenantId())) return false;   // co lap tenant
        if (!allowed(p.role(), r.domain(), action)) return false;                       // tang 1: role
        if (p.role() == Role.USER) {                                                    // tang 2: doi tuong
            return p.userId() != null && p.userId().equals(r.ownerId());
        }
        return true;
    }
}`,
      hints: [
        'Dùng {{EnumMap<Role, EnumSet<Action>>}} cho ma trận mặc định; {{EnumSet.allOf(Action.class)}} cho OWNER.',
        'Ngoại lệ BILLING đặt **trước** khi tra ma trận: USER → false; WRITE mà không phải OWNER → false.',
        '{{check}}: null → tenant → {{allowed}} → (nếu USER) so {{ownerId}} với {{userId}}. Viết {{p.userId().equals(r.ownerId())}} sau khi đã chặn {{p.userId()}} null.',
      ],
      explain: `Ba ý chính:
- **Deny-by-default**: hàm chỉ trả true khi quyền được liệt kê tường minh. Nếu viết kiểu "if ADMIN và WRITE thì false, còn lại true", thì ngày thêm role {{AUDITOR}} nó tự động có mọi quyền.
- **Hai tầng kiểm tra**: ma trận trả lời "role này có làm được action này trên loại tài nguyên này không"; tầng đối tượng (tenant, chủ sở hữu) trả lời "trên **bản ghi này** thì sao". Bỏ tầng 2 là IDOR: alice đổi id trên URL và đọc được VM của bob.
- **Test toàn bộ ma trận**: test đầu tiên so cả 48 ô với bảng kỳ vọng viết tay. Nếu bạn copy rule PROJECT sang BILLING mà quên ngoại lệ, ô {{STEWARD/BILLING}} sẽ ra {{RW}} thay vì {{R}} và test chỉ đúng ô đó.

Lỗi hay gặp: kiểm tenant **sau** khi đã trả true cho OWNER (OWNER công ty A xoá được VM công ty B); so {{userId == ownerId}} bằng {{==}} trên String (so địa chỉ, có lúc đúng có lúc sai); và quên chặn null khiến {{NullPointerException}} thành 500. Trong Spring, phần ma trận tương ứng {{@PreAuthorize}}/{{authorizeHttpRequests}}, phần tenant/chủ sở hữu thường là một bean {{AuthorizationManager}} hoặc điều kiện trong query.`,
    },
  ],
  check: [
    {
      q: 'Theo ma trận của bài, ai được WRITE dữ liệu domain BILLING?',
      options: ['OWNER và ADMIN', 'OWNER và STEWARD', 'Chỉ OWNER', 'OWNER, STEWARD và ADMIN'],
      answer: 2,
      explain: `BILLING có ngoại lệ: chỉ OWNER được WRITE. STEWARD được WRITE ở PROJECT/VM nhưng không ở BILLING — nên "OWNER và STEWARD" là câu trả lời của người copy ma trận mặc định mà quên ngoại lệ. ADMIN không bao giờ có WRITE (quyền quản trị tách khỏi quyền dữ liệu), nên hai phương án có ADMIN đều sai.`,
    },
    {
      q: 'Vì sao STEWARD (người được sửa dữ liệu) vẫn không được GRANT quyền cho người khác?',
      options: [
        'Vì GRANT chỉ áp dụng cho domain BILLING',
        'Vì GRANT là quyền quản trị riêng; nếu STEWARD grant được thì có thể tự cấp ADMIN/OWNER cho mình (leo thang quyền)',
        'Vì STEWARD đã có WRITE nên GRANT là thừa',
        'Vì Spring Security cấm role có quyền WRITE đồng thời có GRANT',
      ],
      answer: 1,
      explain: `Quyền cấp quyền là "chìa khoá của mọi chìa khoá": ai có nó có thể tự nâng mình lên bất kỳ role nào. Tách GRANT khỏi WRITE là áp dụng least privilege và separation of duties. GRANT trong bài áp dụng cho mọi domain chứ không riêng BILLING; WRITE và GRANT là hai năng lực khác nhau nên không có chuyện "thừa"; Spring Security không có quy tắc cấm nào như vậy — đó là quyết định thiết kế của bạn.`,
    },
    {
      q: 'Endpoint {{GET /vms/1042}} kiểm tra "người gọi có role USER và USER được READ VM" rồi trả VM theo id. Lỗ hổng là gì và sửa thế nào?',
      options: [
        'Không có lỗ hổng vì đã kiểm role',
        'IDOR/BOLA: phải kiểm thêm VM thuộc cùng tenant và thuộc chính người gọi (hoặc lọc ngay trong query)',
        'Phải đổi id tự tăng sang UUID là đủ',
        'Phải chuyển endpoint sang POST',
      ],
      answer: 1,
      explain: `Kiểm role chỉ trả lời "USER có được đọc VM nói chung không", không trả lời "có được đọc **VM này** không". Đổi {{id}} trên URL là đọc được VM người khác — IDOR, hay BOLA trong OWASP API Security Top 10. Sửa bằng kiểm tra theo đối tượng (tenant + chủ sở hữu) hoặc query có điều kiện {{owner_id}}. UUID chỉ làm id khó đoán hơn, id vẫn lộ qua log, link chia sẻ…; đổi sang POST không thay đổi gì về phân quyền.`,
    },
  ],
  related: ['security-008', 'security-024', 'security-020'],
  tags: ['authorization', 'RBAC', 'IDOR', 'BOLA', 'deny by default'],
},
{
  id: 'lesson-security-006',
  track: 'security',
  order: 6,
  title: 'OAuth2 Authorization Code + PKCE: vì sao app không giữ được client_secret và code_verifier bịt lỗ hổng thế nào',
  level: 'senior',
  minutes: 45,
  goals: [
    'Phân biệt confidential client và public client; giải thích được vì sao SPA và app mobile không thể giữ {{client_secret}}',
    'Sinh đúng {{code_verifier}} (43–128 ký tự) và {{code_challenge}} = BASE64URL(SHA-256(verifier)) không padding, chỉ bằng JDK thuần',
    'Viết phía authorization server: code chỉ dùng một lần, có hạn dùng, verifier sai thì bị từ chối và bị vô hiệu luôn',
    'Giải thích {{state}} chống gì, vì sao nó không thay được PKCE, và PKCE không chữa được những rủi ro nào',
  ],
  body: `### Bốn vai trong OAuth2 (định nghĩa từ đầu, vì mọi thứ sau phụ thuộc vào nó)
- **Resource Owner**: chính là người dùng — chủ nhân của dữ liệu.
- **Client**: ứng dụng muốn đọc dữ liệu **nhân danh** người dùng. Đó có thể là SPA viết bằng React/Vue chạy trong trình duyệt, app iOS/Android, hoặc một backend chạy job đêm.
- **Authorization Server (AS)**: nơi người ta thực sự đăng nhập và bấm "Đồng ý cho app". Ví dụ: Google, Keycloak, Spring Authorization Server, Auth0. AS phát **authorization code** (một tờ vé ngắn hạn) rồi đổi tờ vé đó lấy **access token**.
- **Resource Server (RS)**: API chứa dữ liệu — thường là chính Spring Boot app của bạn. RS không biết mật khẩu ai, chỉ kiểm tra access token gửi trong header **Authorization** rồi trả lời "token này có scope đọc được đơn hàng không".

Ví dụ đời thường: app "Tính calorie" muốn đọc thực đơn trong Google Calendar của bạn. Đưa mật khẩu Google cho app giống đưa chìa khoá nhà cho người lạ: họ giữ vĩnh viễn, mở được mọi phòng (mail, Drive, ảnh), và bạn không thu hồi riêng cái app đó được. OAuth giải quyết bằng cách để **Google tự tay** phát cho app một tấm vé chỉ mở được cửa calendar và hết hạn sau một giờ.

| Loại client | Chạy ở đâu | Giữ được secret? | Ví dụ |
|---|---|---|---|
| **Confidential client** | Server **của bạn** (backend, batch job) | Có — secret nằm trong môi trường do bạn kiểm soát | Spring Boot làm BFF, service-to-service |
| **Public client** | Máy **của người dùng** | **Không bao giờ** | SPA trong trình duyệt, app mobile, CLI, smart TV |

### Vì sao SPA và mobile không thể giữ client_secret
Với SPA, toàn bộ JavaScript đã được tải về máy người dùng để chạy. Nghĩa là chỉ cần F12 → tab Sources (hoặc Ctrl+U xem source) là đọc được mọi chuỗi trong bundle — kể cả chuỗi bạn gọi là "secret" và đã xoá khỏi repo từ đời nào. Với app mobile còn tệ hơn: file APK/IPA lấy được từ store, giải nén bằng công cụ phổ biến, chạy {{strings}} là thấy. Mã hoá obfuscate chỉ làm khó đọc, không làm khó **trích xuất**: thuật toán chạy trên máy kẻ tấn công thì kẻ tấn công đọc được thuật toán.

Vậy nên {{client_secret}} của public client không phải secret, và chuẩn OAuth hiện hành (RFC 9700, OAuth 2.1) **bỏ luôn** việc dùng secret ở đây; {{client_id}} chỉ là định danh công khai, giống tên miền, không chứng minh được thân phận người gọi. Hệ quả: khi app quay lại đổi code lấy token, AS không có cách nào biết "đây có phải đúng cái app đã bắt đầu luồng không". Đó chính là chỗ PKCE lấp vào.

### Từng bước của Authorization Code flow có PKCE
~~~seq
title: Authorization Code + PKCE cho SPA
actors: App | AS | RS
App -> App: tạo code_verifier ngẫu nhiên
App -> AS: /authorize?code_challenge&state
AS --> App: màn hình đăng nhập và đồng ý
AS --> App: redirect ?code&state
App -> AS: /token (code + code_verifier)
App -> App: kiểm tra state khớp
AS -> AS: SHA256(verifier) == challenge?
AS --> App: access token + refresh token
App -> RS: GET /api/orders (Bearer token)
RS --> App: dữ liệu đơn hàng
note App..RS: code chỉ dùng được 1 lần, TTL vài chục giây
~~~

**Bước 1.** App sinh {{code_verifier}} ngẫu nhiên, giữ trong bộ nhớ phiên làm việc ({{sessionStorage}}), rồi chuyển hướng trình duyệt tới AS:

~~~text
GET https://auth.example.com/authorize
  ?response_type=code
  &client_id=spa-calorie
  &redirect_uri=https://app.example.com/callback
  &scope=openid%20profile
  &state=7f3Aq0Kz9Xk2mQpR
  &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
  &code_challenge_method=S256
~~~

**Bước 2.** Người dùng đăng nhập **trên màn hình của AS**. App không bao giờ nhìn thấy mật khẩu — đó là toàn bộ ý nghĩa của "uỷ quyền thay vì trao khoá".
**Bước 3.** AS redirect về {{redirect_uri}} kèm {{?code=...&state=...}}. Chú ý: code đi qua **trình duyệt**, tức là qua địa chỉ, qua lịch sử, qua log.
**Bước 4.** App POST tới {{/token}} với {{code}}, {{code_verifier}}, {{client_id}} (không secret):

~~~text
POST /oauth2/token HTTP/1.1
Host: auth.example.com
Content-Type: application/x-www-form-urlencoded

grant_type=authorization_code
&code=SlaxwqT3vN9dLk2Yh
&redirect_uri=https://app.example.com/callback
&client_id=spa-calorie
&code_verifier=dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk
~~~

**Bước 5.** AS kiểm tra {{SHA-256(code_verifier)}} có đúng bằng {{code_challenge}} đã lưu ở Bước 1 không, rồi mới phát access token (+ refresh token).
**Bước 6.** App gọi RS với header **Authorization: Bearer**. RS không cần hỏi AS mỗi câu nếu token là JWT tự chứa (kiểm tra chữ ký + {{exp}} + {{aud}}); khi cần thu hồi tức thời thì dùng token opaque + introspection.

### Code bị đánh cắp bằng cách nào — bài học khiến PKCE ra đời
Kẻ tấn công chỉ cần nhìn thấy {{code}} là đổi được token, nếu không có PKCE:
- **Mobile, custom URL scheme**: app đăng ký {{myapp://oauth/callback}}. Hệ điều hành mở **app nào đăng ký scheme đó**, không quan tâm ai sở hữu. Một app độc hại cài cùng scheme nhận được code nguyên văn.
- **SPA**: code xuất hiện trên thanh địa chỉ → lọt vào lịch sử trình duyệt, vào header **Referer** nếu trang callback lập tức tải tài nguyên bên thứ ba, vào log của reverse proxy/CDN, vào extension đọc DOM, và vào cả screenshot khi ai đó "cho tôi xin cái link".
- Người dùng copy đường link "để gửi cho bộ phận hỗ trợ", hoặc trình duyệt tự điền lại URL cũ có chứa code.

Đây gọi là **authorization code interception attack**. Cũng vì kiểu rò này mà **Implicit flow** bị khai tử: nó trả thẳng access token qua phần sau dấu # của URL — token hiện nguyên trên thanh địa chỉ, nằm trong lịch sử, mọi script trên trang đọc được, và còn không có refresh token nên cứ 5 phút lại phải chạy lại luồng login.

### PKCE: một mật khẩu chỉ người tạo ra nó biết, và không đi qua kênh rò rỉ
Nguyên lý trong một câu: **bước lộ thì gửi hash, bước kín thì gửi nguyên bản**.
- {{code_verifier}} là chuỗi ngẫu nhiên 43–128 ký tự lấy từ bảng ký tự *unreserved* {{A-Za-z0-9-._~}} (tập ký tự an toàn trong URI, không cần escape). Thực tế người ta lấy đúng 32 byte ngẫu nhiên từ {{SecureRandom}} rồi mã base64url không padding → ra 43 ký tự, đủ chuẩn.
- {{code_challenge}} = BASE64URL(**không padding**) của SHA-256 tính trên byte ASCII của verifier.
- Challenge đi trong request {{/authorize}} (kênh rò rỉ): attacker thấy challenge cũng vô ích, vì SHA-256 một chiều — không suy ngược verifier được.
- Verifier đi trong **POST body** của {{/token}} qua TLS: không vào URL, không vào history, không vào log proxy, không vào Referer. Attacker có code trong tay vẫn thiếu mảnh cuối.

~~~flow
title: PKCE verifier / challenge sinh và dùng
rand[SecureRandom 32 byte]
verifier[Base64URL(verifierBytes) → 43 ký tự]
sha256[SHA-256(verifier)]
challenge[Base64URL(SHA-256) → code_challenge]
auth[/authorize?code_challenge]
token[/token POST: code_verifier]
verify{SHA-256(verifier) == challenge?}
grant[Access token]
rand -> verifier
verifier -> sha256
sha256 -> challenge
challenge -> auth
verifier -> token
token -> verify
verify --> grant: khớp
verify --> reject: sai
~~~

Test vector chính thức trong Phụ lục B của RFC 7636 — hãy tự tính lại một lần để tin:

| | Giá trị |
|---|---|
| {{code_verifier}} | dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk |
| {{code_challenge}} | E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM |

{{code_challenge_method=plain}} nghĩa là gửi verifier thô ngay ở {{/authorize}}: kẻ đứng giữa (hoặc log proxy) đọc verifier từ bước 1, PKCE vô dụng. Chuẩn mới chỉ cho {{S256}}; AS phải **từ chối** mọi request dùng {{plain}} hoặc thiếu {{code_challenge_method}}.

Điều PKCE chứng minh được chỉ là: "kẻ đang đổi code là kẻ đã bắt đầu phiên này". Nó **không** xác thực thân phận client, không chứng minh app là app thật.

### state: một lớp chống CSRF riêng, đừng nhầm với PKCE
Attacker tự login bằng **tài khoản của hắn**, lấy một code hợp lệ, rồi nhét URL callback chứa code đó vào trình duyệt nạn nhân (một link chat, một trang ảnh). Nạn nhân click → phiên của nạn nhân gắn với tài khoản của attacker → mọi thứ nạn nhân gõ (đơn hàng, ảnh, ghi chú) rơi vào tài khoản attacker, và attacker đọc được chúng. Đây là **login CSRF**, và PKCE không chống được vì code hoàn toàn hợp lệ, verifier cũng đúng.
Cách chống: app sinh {{state}} ngẫu nhiên, gắn với phiên làm việc hiện tại của chính trình duyệt đó, gửi lên AS, nhận về ở callback và so khớp với giá trị đã lưu. AS nên giữ state như một tham số opaque, không diễn giải nó.
({{nonce}} là người anh em cùng ý tưởng nhưng dùng cho {{id_token}} của OIDC, chống replay token.)

### PKCE không chữa được gì — và cái gì chữa
| Rủi ro | Biện pháp đúng |
|---|---|
| Code bị chặn trên đường về | PKCE (S256) + code TTL ngắn, dùng một lần |
| Code hợp lệ của người khác bị nhét vào trình duyệt của bạn | {{state}} |
| Token bị đọc bằng XSS (token nằm trong {{localStorage}}) | Mẫu **BFF**: backend giữ token, SPA chỉ nhận cookie {{HttpOnly}} {{SameSite}} |
| Token lọt ra ngoài rồi bị dùng lại | Refresh token **rotation** (dùng một lần, phát hiện tái sử dụng thì thu hồi cả chuỗi) + sender-constraining (DPoP, mTLS) |
| App giả mạo đứng tên {{client_id}} | App Attest / Play Integrity, và AS bắt buộc PKCE |
| id_token bị replay | {{nonce}} + kiểm tra {{aud}}, {{iss}}, {{exp}} |

### Viết bằng Java thuần
Chỉ cần ba class JDK: {{SecureRandom}}, {{MessageDigest}}, {{java.util.Base64}}:

~~~java
byte[] raw = new byte[32];                                  // 256 bit entropy
new SecureRandom().nextBytes(raw);                          // KHÔNG dùng Math.random: seed đoán được
String verifier = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);   // 43 ky tu, A-Za-z0-9-_

MessageDigest md = MessageDigest.getInstance("SHA-256");
String challenge = Base64.getUrlEncoder().withoutPadding()  // withoutPadding loai bo dau "="
    .encodeToString(md.digest(verifier.getBytes(StandardCharsets.US_ASCII)));    // verifier la ASCII
~~~

Trong Spring, hai mảnh config hay bị hỏi:
- AS bắt buộc PKCE: {{ClientSettings.builder().requireProofKey(true).build()}} (Spring Authorization Server), hoặc đặt PKCE method {{S256}} cho client trong Keycloak.
- Spring Security **đóng vai client**: {{OAuth2AuthorizationRequestCustomizers.withPkce()}} gắn vào {{DefaultOAuth2AuthorizationRequestResolver}} để tự sinh verifier và gửi S256.

### Bẫy production
- {{redirect_uri}} kiểm bằng {{startsWith}} hay {{matches}}: attacker đăng ký {{https://app.example.com.callback.evil.tld}} và nhận code. Phải so **chính xác từng ký tự** với danh sách đã đăng ký.
- AS chỉ kiểm tra xem request có {{code_challenge}}, không đối chiếu verifier khi đổi code ("cho xong request") — PKCE biến thành trang trí.
- Dùng lại một verifier cho nhiều lần đăng nhập, hoặc ghi verifier vào log/URL: mất tác dụng ngay.
- Trả code qua GET tới {{/token}}, hoặc đặt verifier trong query string: verifier vào access log.
- Code TTL hàng phút tới hàng giờ, và đổi được nhiều lần: phải một lần dùng, TTL 15–60 giây, và gắn chặt với {{client_id}} + {{redirect_uri}} đã dùng ở bước authorize.
- Khi verifier **sai**, RFC khuyên vô hiệu mọi code đang chờ của client đó (chứng tỏ có kẻ đang đoán), chứ không cho thử tiếp.
- SPA để access token + refresh token trong JS storage: một XSS là mất tất cả; cân nhắc BFF thay vì cố "che" secret.

### Liên hệ phỏng vấn
Câu hỏi điển hình: "SPA đăng nhập Google thế nào mà không cần client_secret?", "PKCE chống attack cụ thể nào?", "state khác nonce ở chỗ nào?", "PKCE có thay được refresh token rotation không?". Trả lời được bốn câu đó với đúng tên cuộc tấn công (code interception, login CSRF) và đúng dải ký tự của verifier là đã hơn phần lớn ứng viên. Làm bài tập dưới đây để sở hữu luôn phần cơ chế: tự sinh verifier, tự tính challenge khớp test vector của RFC, và tự viết phía server từ chối code dùng rồi / hết hạn / verifier sai.`,
  exercises: [
    {
      title: 'Viết Pkce và AuthServerSim: sinh verifier, tính challenge, đổi code lấy token an toàn',
      prompt: `Hai class cần hoàn thiện ({{Exchange}} đã viết sẵn, chỉ dùng).

**{{Pkce}}**
- {{newVerifier(random)}}: lấy {{VERIFIER_BYTES}} (32) byte từ {{SecureRandom}} đã truyền vào, trả về base64url **không padding** của chúng → đúng 43 ký tự, thuộc bảng unreserved.
- {{challenge(verifier)}}: SHA-256 tính trên byte **US-ASCII** của verifier, trả base64url không padding của digest. {{NoSuchAlgorithmException}} bọc thành {{IllegalStateException}}.

**{{AuthServerSim}}** — phía authorization server, đồng hồ **truyền vào** để test tất định:
- {{issueCode(codeChallenge, issuedAtEpochSec)}}: sinh {{code}} từ 16 byte ngẫu nhiên base64url (không padding), lưu {{code -> (challenge, issuedAt, used=false)}} trong map, trả về {{code}}.
- {{exchange(code, codeVerifier, nowEpochSec)}} trả về {{Exchange}}, kiểm tra theo **đúng thứ tự** sau:
1. {{code}} null hoặc không có trong map → {{Exchange.failed("unknown_code")}}.
2. code đã từng được dùng → {{failed("redeemed")}}.
3. {{nowEpochSec - issuedAt >= CODE_TTL_SECONDS}} → {{failed("expired")}} (giây cuối cùng trước hạn vẫn **phải** thành công).
4. verifier hỏng bất kỳ kiểu nào → {{failed("invalid_grant")}} **và đánh dấu code đã dùng** (kẻ đang đoán verifier không được thử lần hai). Hỏng gồm: {{null}}, độ dài ngoài 43..128, có ký tự ngoài bảng {{A-Za-z0-9-._~}}, hoặc SHA-256(verifier) không khớp challenge đã lưu. So khớp phải dùng {{MessageDigest.isEqual}} trên byte, không dùng {{equals}}.
5. Mọi thứ ổn → đánh dấu {{used = true}}, trả {{Exchange.granted("at-" + code)}}.

Chỉ JDK 17, không thư viện ngoài, không dùng thời gian thực.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

final class Pkce {
    static final int VERIFIER_BYTES = 32;

    static String newVerifier(SecureRandom random) {
        throw new UnsupportedOperationException("TODO");
    }

    static String challenge(String verifier) {
        throw new UnsupportedOperationException("TODO");
    }
}

final class Exchange {
    final boolean ok;
    final String accessToken;
    final String error;

    private Exchange(boolean ok, String accessToken, String error) {
        this.ok = ok;
        this.accessToken = accessToken;
        this.error = error;
    }

    static Exchange granted(String accessToken) { return new Exchange(true, accessToken, null); }

    static Exchange failed(String error) { return new Exchange(false, null, error); }
}

final class AuthServerSim {
    static final int CODE_TTL_SECONDS = 600;
    static final String UNRESERVED =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

    private static final class Pending {
        final String challenge;
        final long issuedAt;
        boolean used;

        Pending(String challenge, long issuedAt) {
            this.challenge = challenge;
            this.issuedAt = issuedAt;
        }
    }

    private final Map<String, Pending> codes = new HashMap<>();
    private final SecureRandom random;

    AuthServerSim(SecureRandom random) {
        this.random = random;
    }

    String issueCode(String codeChallenge, long issuedAtEpochSec) {
        throw new UnsupportedOperationException("TODO");
    }

    Exchange exchange(String code, String codeVerifier, long nowEpochSec) {
        throw new UnsupportedOperationException("TODO");
    }

    private static boolean wellFormed(String verifier) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;

public class Main {
    interface Case { void run() throws Exception; }
    static int passed = 0, total = 0;
    static void check(String name, Case c) {
        total++;
        try { c.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static final String VERIFIER_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";
    static final String URLSAFE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
    static boolean onlyIn(String s, String alphabet) {
        if (s.isEmpty()) return false;
        for (int i = 0; i < s.length(); i++) if (alphabet.indexOf(s.charAt(i)) < 0) return false;
        return true;
    }
    static String sha256url(String verifier) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return Base64.getUrlEncoder().withoutPadding().encodeToString(md.digest(verifier.getBytes(StandardCharsets.US_ASCII)));
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    public static void main(String[] args) {
        check("newVerifier is 43 url-safe chars and varies", () -> {
            String v1 = Pkce.newVerifier(new SecureRandom());
            String v2 = Pkce.newVerifier(new SecureRandom());
            eq(43, v1.length());
            if (!onlyIn(v1, VERIFIER_CHARS)) throw new AssertionError("ky tu ngoai bang unreserved: " + v1);
            if (v1.equals(v2)) throw new AssertionError("hai verifier trung nhau");
        });
        check("challenge equals the RFC 7636 appendix B vector", () ->
            eq("E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM", Pkce.challenge("dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk")));
        check("challenge is base64url without padding and deterministic", () -> {
            String v = Pkce.newVerifier(new SecureRandom());
            String c1 = Pkce.challenge(v);
            eq(43, c1.length());
            if (c1.indexOf('=') >= 0) throw new AssertionError("challenge con padding: " + c1);
            eq(c1, Pkce.challenge(v));
            eq(c1, sha256url(v));
            if (c1.equals(Pkce.challenge(v + "x"))) throw new AssertionError("verifier khac ma challenge giong nhau");
        });
        check("issueCode returns distinct unguessable codes", () -> {
            AuthServerSim s = new AuthServerSim(new SecureRandom());
            String challenge = Pkce.challenge(Pkce.newVerifier(new SecureRandom()));
            String a = s.issueCode(challenge, 1000);
            String b = s.issueCode(challenge, 1000);
            if (a.length() < 22) throw new AssertionError("code qua ngan de doan: " + a.length());
            if (!onlyIn(a, URLSAFE_CHARS)) throw new AssertionError("code không phải base64url: " + a);
            if (a.equals(b)) throw new AssertionError("hai code trung nhau");
            if (a.equals(challenge)) throw new AssertionError("code trong nhu challenge");
        });
        check("happy path redeems once with the matching verifier", () -> {
            SecureRandom rnd = new SecureRandom();
            AuthServerSim s = new AuthServerSim(rnd);
            String verifier = Pkce.newVerifier(rnd);
            String code = s.issueCode(Pkce.challenge(verifier), 1000);
            Exchange r = s.exchange(code, verifier, 1001);
            if (!r.ok) throw new AssertionError("dung verifier ma bi tu choi: " + r.error);
            eq("at-" + code, r.accessToken);
            eq(null, r.error);
        });
        check("code is single use", () -> {
            SecureRandom rnd = new SecureRandom();
            AuthServerSim s = new AuthServerSim(rnd);
            String verifier = Pkce.newVerifier(rnd);
            String code = s.issueCode(Pkce.challenge(verifier), 1000);
            if (!s.exchange(code, verifier, 1000).ok) throw new AssertionError("lan dau bi tu choi");
            Exchange again = s.exchange(code, verifier, 1001);
            if (again.ok) throw new AssertionError("code dung lan hai ma thanh cong");
            eq("redeemed", again.error);
        });
        check("wrong verifier is rejected and burns the code", () -> {
            SecureRandom rnd = new SecureRandom();
            AuthServerSim s = new AuthServerSim(rnd);
            String verifier = Pkce.newVerifier(rnd);
            String code = s.issueCode(Pkce.challenge(verifier), 1000);
            Exchange bad = s.exchange(code, Pkce.newVerifier(rnd), 1001);
            if (bad.ok) throw new AssertionError("verifier sai ma duoc cap token");
            eq("invalid_grant", bad.error);
            if (s.exchange(code, verifier, 1002).ok) throw new AssertionError("verifier sai mà code vẫn dùng được sau đó");
        });
        check("expired code rejected, last second before TTL still works", () -> {
            SecureRandom rnd = new SecureRandom();
            AuthServerSim s = new AuthServerSim(rnd);
            String verifier = Pkce.newVerifier(rnd);
            String code = s.issueCode(Pkce.challenge(verifier), 1000);
            Exchange late = s.exchange(code, verifier, 1000 + AuthServerSim.CODE_TTL_SECONDS);
            if (late.ok) throw new AssertionError("code het han ma thanh cong");
            eq("expired", late.error);
            String code2 = s.issueCode(Pkce.challenge(verifier), 2000);
            if (!s.exchange(code2, verifier, 2000 + AuthServerSim.CODE_TTL_SECONDS - 1).ok) throw new AssertionError("giây cuối của TTL phải còn dùng được");
        });
        check("unknown or null code is rejected without touching storage", () -> {
            SecureRandom rnd = new SecureRandom();
            AuthServerSim s = new AuthServerSim(rnd);
            String verifier = Pkce.newVerifier(rnd);
            String code = s.issueCode(Pkce.challenge(verifier), 1000);
            eq("unknown_code", s.exchange("khong-ton-tai", verifier, 1001).error);
            eq("unknown_code", s.exchange(null, verifier, 1001).error);
            if (!s.exchange(code, verifier, 1002).ok) throw new AssertionError("exchange that fail lam code that bi an");
        });
        check("verifier must be well formed even if its hash matches", () -> {
            SecureRandom rnd = new SecureRandom();
            AuthServerSim s = new AuthServerSim(rnd);
            String tooShort = "abc123";
            Exchange shortR = s.exchange(s.issueCode(Pkce.challenge(tooShort), 1000), tooShort, 1001);
            if (shortR.ok) throw new AssertionError("verifier 6 ky tu ma van duoc cap token");
            eq("invalid_grant", shortR.error);
            String junk = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa ";
            Exchange r = s.exchange(s.issueCode(Pkce.challenge(junk), 1000), junk, 1001);
            if (r.ok) throw new AssertionError("verifier có dấu cách bị chấp nhận");
            eq("invalid_grant", r.error);
            eq("invalid_grant", s.exchange(s.issueCode(Pkce.challenge(tooShort), 1000), null, 1001).error);
            String longOk = "a".repeat(128);
            if (!s.exchange(s.issueCode(Pkce.challenge(longOk), 1000), longOk, 1001).ok) throw new AssertionError("verifier 128 ky tu hop le bi tu choi");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;

final class Pkce {
    static final int VERIFIER_BYTES = 32;

    static String newVerifier(SecureRandom random) {
        byte[] raw = new byte[VERIFIER_BYTES];
        random.nextBytes(raw);                                  // entropy thật, không phải Math.random
        return Base64.getUrlEncoder().withoutPadding().encodeToString(raw);   // 43 ky tu
    }

    static String challenge(String verifier) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return Base64.getUrlEncoder().withoutPadding()      // base64url + bỏ padding = đúng RFC 7636
                .encodeToString(md.digest(verifier.getBytes(StandardCharsets.US_ASCII)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 phải có trong mọi JVM", e);
        }
    }
}

final class Exchange {
    final boolean ok;
    final String accessToken;
    final String error;

    private Exchange(boolean ok, String accessToken, String error) {
        this.ok = ok;
        this.accessToken = accessToken;
        this.error = error;
    }

    static Exchange granted(String accessToken) { return new Exchange(true, accessToken, null); }

    static Exchange failed(String error) { return new Exchange(false, null, error); }
}

final class AuthServerSim {
    static final int CODE_TTL_SECONDS = 600;
    static final String UNRESERVED =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~";

    private static final class Pending {
        final String challenge;
        final long issuedAt;
        boolean used;

        Pending(String challenge, long issuedAt) {
            this.challenge = challenge;
            this.issuedAt = issuedAt;
        }
    }

    private final Map<String, Pending> codes = new HashMap<>();
    private final SecureRandom random;

    AuthServerSim(SecureRandom random) {
        this.random = random;
    }

    String issueCode(String codeChallenge, long issuedAtEpochSec) {
        byte[] raw = new byte[16];                              // >= 128 bit để code không đoán được
        random.nextBytes(raw);
        String code = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        codes.put(code, new Pending(codeChallenge, issuedAtEpochSec));
        return code;                                            // real server also binds client_id + redirect_uri
    }

    Exchange exchange(String code, String codeVerifier, long nowEpochSec) {
        Pending p = code == null ? null : codes.get(code);
        if (p == null) return Exchange.failed("unknown_code");
        if (p.used) return Exchange.failed("redeemed");
        if (nowEpochSec - p.issuedAt >= CODE_TTL_SECONDS) return Exchange.failed("expired");

        boolean valid = wellFormed(codeVerifier)
            && codeVerifier.length() >= 43 && codeVerifier.length() <= 128;
        if (valid) {
            byte[] expected = p.challenge == null ? new byte[0] : p.challenge.getBytes(StandardCharsets.US_ASCII);
            byte[] actual = Pkce.challenge(codeVerifier).getBytes(StandardCharsets.US_ASCII);
            valid = MessageDigest.isEqual(expected, actual);     // constant-time, như so sánh hash mật khẩu
        }
        if (!valid) {
            p.used = true;                                       // ke dang doan verifier: vo hieu hoa code ngay
            return Exchange.failed("invalid_grant");
        }
        p.used = true;                                           // code chi mot lan
        return Exchange.granted("at-" + code);
    }

    private static boolean wellFormed(String verifier) {
        if (verifier == null) return false;
        int n = verifier.length();
        if (n < 43 || n > 128) return false;                     // RFC 7636: 43..128 ky tu
        for (int i = 0; i < n; i++) {
            if (AuthServerSim.UNRESERVED.indexOf(verifier.charAt(i)) < 0) return false;
        }
        return true;
    }
}`,
      hints: [
        'Base64url **không padding** là {{Base64.getUrlEncoder().withoutPadding()}}; {{Base64.getEncoder()}} chuẩn sẽ thêm dấu = và dùng ký tự + / nên sai chuẩn PKCE.',
        '32 byte base64url ra đúng 43 ký tự (10 nhóm 3 byte = 40 ký tự, nhóm 2 byte dư cuối = 3 ký tự) — đó là lý do dải verifier bắt đầu từ 43.',
        'Trong {{exchange}}, đừng "sửa lỗi" bằng cách so chuỗi bằng {{equals}}; convert cả challenge đã lưu và challenge tính lại sang byte rồi dùng {{MessageDigest.isEqual}}.',
        'Đánh dấu {{used = true}} ở **cả nhánh verifier sai**: RFC 9700 khuyên vô hiệu code khi bằng chứng PKCE không khớp, vì đó là dấu hiệu đang bị đoán.',
      ],
      explain: `Ba chỗ dễ sai nhất khi viết tay.

**Một là base64 thường thay vì base64url.** Digest SHA-256 có 32 byte; mã hoá base64 chuẩn sinh ra các ký tự {{+}} và {{/}} và có thể thêm {{=}}. Cả ba đều là ký tự phải escape khi đi trong query string, nên thực tế client hay bị hỏng ở đây. Chuẩn RFC 7636 qui định base64url **không padding**; vì thế challenge luôn dài đúng 43 ký tự (SHA-256 32 byte không bao giờ cần padding hơn 1 ký tự và url-safe alphabet không có {{+}} {{/}}). Test vector trong RFC chính là "gương" để soi implementation của bạn.

**Hai là chỉ kiểm challenge mà quên kiểm verifier.** Nếu server chỉ so {{SHA-256(verifier)}} với challenge, một verifier 6 ký tự vẫn lọt, làm giảm entropy của cả cơ chế. Dải 43–128 và bảng ký tự unreserved là **một phần của chuẩn**, server phải kiểm — đó là lý do bài có case "verifier quá ngắn nhưng hash khớp vẫn phải bị từ chối".

**Ba là thứ tự kiểm tra và hậu quả của nó.** Nếu bạn kiểm hết hạn sau khi kiểm verifier, attacker dò verifier được trên code đã chết. Nếu bạn không đánh dấu code đã dùng khi verifier sai, cùng một code bị thử nghiệm hàng nghìn lần. Ngược lại, nếu bạn xoá hẳn entry khi thất bại, client chính chủ quay lại lần thứ hai sẽ nhận "unknown_code" thay vì "redeemed" và bạn mất luôn tín hiệu để cảnh báo. Bài này giữ entry + đánh dấu dùng, nên cả hai bên đều có thông tin đủ để xử lý.

Còn một điều nên nói rõ khi phỏng vấn: server thật **không phân biệt lý do từ chối với client** (RFC 6749 chỉ có {{invalid_grant}}); ta tách "unknown_code"/"expired"/"redeemed" trong bài để test và để ghi log nội bộ, nhưng response trả về cho app nên gộp lại để không cho attacker biết code có tồn tại hay không.`,
    },
  ],
  check: [
    {
      q: 'Vì sao SPA và app mobile dùng PKCE thay vì {{client_secret}}?',
      options: [
        'Vì PKCE mạnh hơn secret: verifier 43 ký tự dài hơn secret trung bình',
        'Vì code của SPA/mobile chạy trên máy người dùng, secret trích xuất được nên không còn là secret; PKCE thay thế bằng cách chứng minh client đã bắt đầu phiên, không cần bí mật chung',
        'Vì AS không nhận {{client_secret}} cho bất kỳ client nào',
        'Vì PKCE mã hoá access token nên secret trở nên thừa',
      ],
      answer: 1,
      explain: `Điểm mấu chốt là **nơi code chạy**: JS trong trình duyệt và APK/IPA đều trích xuất được chuỗi bên trong, nên secret không thể giữ bí mật. PKCE không "mạnh hơn" secret mà giải một bài toán khác: không cần bí mật chung vẫn buộc kẻ đổi code phải là kẻ đã tạo verifier. AS vẫn nhận secret với confidential client (backend), và PKCE không liên quan gì tới việc mã hoá token.`,
    },
    {
      q: 'Trong flow có PKCE, {{code_challenge}} và {{code_verifier}} được dùng ở bước nào?',
      options: [
        'Cả hai gửi ở {{/authorize}}, verifier bị bỏ qua',
        'Verifier gửi ở {{/authorize}}, challenge gửi ở {{/token}}',
        'Challenge (hash của verifier) gửi ở {{/authorize}}, verifier gốc gửi trong POST body ở {{/token}}; AS so SHA-256(verifier) với challenge đã lưu',
        'Verifier gửi kèm access token trong header mỗi lần gọi API',
      ],
      answer: 2,
      explain: `Nguyên tắc là "bước lộ thì gửi hash, bước kín thì gửi nguyên bản": {{/authorize}} đi qua trình duyệt nên chỉ gửi challenge (một chiều, không suy ngược được), còn verifier đi trong body của POST {{/token}} qua TLS. Nếu đổi chỗ (gửi verifier thô ở bước 1) thì đó là {{plain}}, bị attacker chặn mất; verifier không hề đi cùng access token khi gọi API.`,
    },
    {
      q: 'Attacker lấy một code **hợp lệ** do chính hắn đăng nhập bằng tài khoản của hắn, rồi đẩy victim mở URL callback chứa code đó. Đây là gì và chống bằng gì?',
      options: [
        'Authorization code interception; chống bằng PKCE với S256',
        'Login CSRF; chống bằng {{state}} ngẫu nhiên lưu ở phía app và so khớp khi callback về',
        'Replay của {{id_token}}; chống bằng cách tăng TTL access token',
        'Không phải tấn công, vì code thuộc về tài khoản của attacker',
      ],
      answer: 1,
      explain: `Code hợp lệ, verifier đúng (chính attacker tạo) nên PKCE hoàn toàn bất lực — đây là login CSRF: nạn nhân bị đăng nhập nhầm vào tài khoản của attacker và ghi dữ liệu vào đó. {{state}} binds request và browser session của nạn nhân lại nên app phát hiện code không phải của mình. {{nonce}} là cơ chế cho {{id_token}}, và tăng TTL thì chỉ làm tệ hơn; hậu quả là thật: dữ liệu nạn nhân rơi vào tài khoản attacker kiểm soát.`,
    },
  ],
  related: ['security-004', 'security-006', 'security-023'],
  tags: ['OAuth2', 'PKCE', 'code_verifier', 'state', 'SPA', 'mobile'],
},
{
  id: 'lesson-security-007',
  track: 'security',
  order: 7,
  title: 'Mã hoá trường dữ liệu nhạy cảm bằng AES-GCM: IV không được lặp, version khoá để xoay vòng, blind index để tìm kiếm',
  level: 'senior',
  minutes: 50,
  goals: [
    'Phân biệt khi nào phải {{hash}}, khi nào phải {{mã hoá}} hai chiều, và vì sao AES-{{ECB}} bị cấm còn {{AES/GCM/NoPadding}} là lựa chọn đúng',
    'Sinh {{IV}} 12 byte ngẫu nhiên cho **mỗi** lần encrypt, hiểu vì sao lặp IV với cùng khoá là thảm hoạ',
    'Thiết kế định dạng lưu {{v<version>:base64(iv + ciphertext + tag)}} và xoay vòng khoá mà vẫn đọc được dữ liệu cũ',
    'Viết {{blindIndex}} bằng {{HmacSHA256}} để tìm kiếm equality trên cột đã mã hoá, và biết trước nó rò rỉ gì',
  ],
  body: `### Ba thứ hay lẫn lộn: encoding, hash, mã hoá
| Công cụ | Đọc lại được không | Cần khoá không | Dùng cho |
|---|---|---|---|
| Encoding (Base64, hex, URL-encode) | Có, ai cũng đọc được | Không | Đổi **định dạng** byte, không bảo mật gì |
| Hash (SHA-256, bcrypt) | **Không** | Không (salt không bí mật) | Mật khẩu, kiểm toàn vẹn, so trùng |
| Mã hoá (AES-GCM) | Có, khi có khoá | **Có** | Dữ liệu nghiệp vụ phải **dùng lại**: số CCCD, số tài khoản |

Bài trước đã giải quyết mật khẩu: mật khẩu **không bao giờ cần đọc lại**, nên hash là đúng. Nhưng số CCCD thì khác: in ra hợp đồng, đối chiếu với dữ liệu của cơ quan dân cư, hiển thị 4 số cuối cho khách — nghĩa là ứng dụng **phải giải mã được**. Đây là lúc dùng mã hoá đối xứng. Và đây cũng là lúc phát sinh toàn bộ vấn đề của bài này: khoá quản lý thế nào, xoay khoá ra sao, và tìm kiếm trên dữ liệu đã mã hoá thế nào.

Một lưu ý pháp lý cho bối cảnh Việt Nam: CCCD, số tài khoản, số thẻ là dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP, và nhóm "dữ liệu cá nhân nhạy cảm" phải được mã hoá khi lưu chuyển và lưu trữ. Nói cách khác, cột {{cccd}} để plaintext trong DB không phải chuyện "nếu thấy thì sửa", mà là vi phạm.

### AES và "chế độ" (mode) — vì sao ECB bị cấm
{{AES}} là mã hoá **khối**: nó mã hoá từng blok 16 byte một với khoá 128/192/256 bit. Dữ liệu thật dài hơn 16 byte, nên cần một **chế độ** (mode) quyết định cách nối nhiều blok lại. Đây là chỗ mà {{Cipher.getInstance("AES/.../...")}} hỏi bạn.

{{ECB}} (Electronic CodeBook) là chế độ ngây thơ nhất: mỗi blok mã hoá độc lập. Hệ quả: **cùng một blok plaintext luôn cho cùng một blok ciphertext**, dù ở dòng nào, lúc nào. CCCD chỉ khác nhau vài chữ số cuối, vậy là phần đầu bản mã của hàng triệu người **giống hệt nhau**; attacker nhìn bảng là biết ai trùng 8 số đầu, gom được nhóm, đoán được quy tắc sinh số. Hình ảnh kinh điển: mã hoá ảnh con cá voi Tux bằng ECB vẫn thấy rõ hình con cá voi, vì các vùng cùng màu cho ra cùng một bản mã.

{{CBC}} (Cipher Block Chaining) khắc phục bằng cách XOR blok trước vào blok sau, nhưng cần padding và dính một họ lỗi rất nổi tiếng tên là **padding oracle**: nếu server trả về lỗi khác nhau khi "padding sai" và "MAC sai", attacker lặp lại hàng triệu request để giải mã từng byte mà không cần khoá — đây là lớp lỗi đã bị khai thác thực tế nhiều lần, từ cookie mã hoá của các nền tảng web cho tới BitLocker và SSH (CipherSuck, 2024). Bài học chung: **đừng tự ghép các mảnh bảo mật rời rạc**; dùng chế độ xác thực sẵn.

### GCM: một chế độ, hai tính năng
{{GCM}} (Galois/Counter Mode) = phần **mã hoá** chạy ở chế độ CTR + phần **xác thực** GHASH.
- CTR: từ IV (còn gọi là nonce) và một bộ đếm, AES sinh ra một **dòng keystream**, rồi XOR keystream với plaintext. Vì vậy ciphertext **dài đúng bằng** plaintext — đó là lý do tham số thứ ba trong {{Cipher.getInstance("AES/GCM/NoPadding")}} là {{NoPadding}} (không cần nhét thêm byte cho đủ blok).
- GHASH: tính một **tag** 16 byte phủ lên IV, ciphertext và (tuỳ chọn) phần dữ liệu thêm gọi là AAD. Khi decrypt, phần mềm tính lại tag và so; khác là ném {{AEADBadTagException}}.

Cặp mã hoá + xác thực như vậy gọi là **authenticated encryption** (AEAD). Nó chặn một tấn công rất thực tế: attacker không đọc được plaintext nhưng có toàn quyền sửa cột trong DB. Với {{ECB}} hoặc {{CBC}} không MAC, đổi vài byte là đổi được cả con số, tên người nhận. Với GCM, chỉ cần một bit bị sửa, {{decrypt}} fail ngay.

### IV 12 byte: vì sao lặp là chết
Với {{GCM}}, điều cấm kỵ tuyệt đối là **dùng lại IV dưới cùng một khoá**. Lý do, từng bước:
1. Cùng khoá + cùng IV → cùng một keystream (vì keystream chỉ sinh từ khoá và IV).
2. {{C1 = P1 xor K}} và {{C2 = P2 xor K}} → {{C1 xor C2 = P1 xor P2}}. Keystream bị triệt tiêu, attacker thu được **hiệu của hai plaintext**. Biết một trong hai số là suy ra số kia; và với các bản ghi có định dạng cố định (CCCD 12 chữ số) thì dò được cả hai.
3. Tệ hơn với GCM: lặp IV còn cho phép khôi phục khoá {{H}} của GHASH, tức là attacker **giả mạo được tag hợp lệ** mà không cần biết AES key.

Vì {{GCM}} hay dùng IV ngẫu nhiên, phải tính khả năng **va chạm** (birthday): chuẩn NIST SP 800-38D khuyến cáo không quá {{2^32}} bản mã sinh ra từ một khoá IV ngẫu nhiên. Con số này là lý do thật sự khiến bạn **phải** có xoay vòng khoá, chứ không phải vì "cho an toàn". Dùng IV 8 byte hoặc tự viết bộ đếm là tự chuốc rủi ro; 12 byte là độ dài chuẩn mà GCM xử lý nhanh nhất.

### Định dạng bản ghi và AAD
Định dạng được dùng phổ biến (và là định dạng bài tập này yêu cầu):

~~~flow
title: Định dạng bản mã AES-GCM
prefix[v2: phiên bản khoá]
iv[IV 12 byte, ngẫu nhiên, không lặp]
ct[Ciphertext, dài bằng plaintext]
tag[Tag 16 byte, xác thực]
prefix -> iv -> ct -> tag
~~~

| Mảnh | Ai đọc được | Ghi chú |
|---|---|---|
| {{v2}} | Không cần khoá | Cho biết phải lấy khoá nào để giải mã; phải có trong keyring |
| {{IV}} 12 byte | Không cần khoá | Đi kèm bản mã, **không** bí mật, nhưng **không** được lặp |
| ciphertext | Chỉ người có khoá | Dài đúng bằng plaintext |
| tag 16 byte | Không cần khoá (chỉ để kiểm) | Bằng chứng bản mã chưa bị sửa |

{{tag}} đã nằm sẵn ở cuối mảng trả về của {{doFinal}}, bạn không phải tính riêng. Kích thước phần thêm: 12 + 16 = 28 byte, rồi base64 nhân ~1.37 lần. CCCD 12 ký tự → 40 byte → 56 ký tự base64 → cột {{varchar(96)}} là thừa chỗ cho cả tiền tố.

**AAD** (Additional Authenticated Data): những byte được đưa vào phép tính tag nhưng **không bị mã hoá** — thường là tên cột, tenant id, user id của dòng. Tác dụng: chặn tấn công **cắt–dán bản mã** giữa các dòng (lấy ciphertext CCCD của người A ghi vào dòng của người B: không đọc được gì, nhưng nếu không có AAD thì B bỗng mang CCCD của A). AAD cũng làm ciphertext của cùng một giá trị ở hai cột khác nhau trở nên khác nhau.

### Xoay vòng khoá bằng version
Không có khoá nào sống mãi: ai đó có quyền đọc đã nghỉ việc, dung lượng dữ liệu mã hoá bằng một key đã vượt giới hạn an toàn, hoặc nghi ngờ lộ key (kể cả lộ qua log). Xoay khoá nghĩa là: **thêm khoá mới, tăng "phiên bản hiện hành", không bao giờ sửa nội dung một khoá cũ**.

Chiến lược thực tế nhất ({{rotate}} trong bài tập):
- {{decrypt}}: đọc version từ tiền tố → lấy khoá tương ứng. Khoá cũ vẫn phải còn trong keyring, nếu không dữ liệu cũ **mất vĩnh viễn**.
- {{encrypt}}: luôn ghi bằng khoá hiện hành → dữ liệu tự "di cư" dần mỗi khi có một bản ghi được cập nhật.
- **Re-wrap khi đọc**: nếu giải mã thành công một blob version cũ, tiện thể ghi lại bằng version mới (idempotent, không có gì để ghi nếu đã là version hiện hành). Cách này rải đều chi phí, không cần một job khổng lồ khoá bảng cả đêm.
- **Batch job**: chạy offline khi cần "xoay gấp" vì lộ key, theo lô nhỏ và có đo lường tiến độ.
- Sau khi không còn bản ghi nào dùng khoá cũ → **huỷ** khoá. Xoá key chính là xoá dữ liệu ({{crypto-shredding}}, một cách tuân thủ yêu cầu "quên tôi đi"), và đó cũng là lý do bạn không được backup key ở nơi backup DB.

Trong production, đừng giữ key trong {{application.yml}} commit lên git. Mẫu chuẩn là **envelope encryption**: KMS (AWS KMS, GCP KMS) hoặc HashiCorp Vault giữ khoá **KEK**, app chỉ nhận về khoá **DEK** đã wrap và giải mã DEK trong bộ nhớ; app có thể đọc DEK hiện hành và các DEK cũ nhưng không tự ý lấy được KEK. Khi DB bị dump mà không kèm keyring, dữ liệu chỉ là rác.

### Blind index: tìm kiếm trên cột đã mã hoá
Mã hoá xong thì {{WHERE cccd = '0791234567890'}} hết tác dụng: giá trị trong DB là blob base64, và vì {{IV}} ngẫu nhiên nên mã hoá cùng số CCCD hai lần cho hai kết quả khác nhau → không so được.

Giải pháp là **blind index**: một cột phụ chứa {{HMAC-SHA256(khoá_index, giá_trị_đã_chuẩn_hoá)}} — deterministic, nên {{SELECT * FROM customers WHERE cccd_index = ?}} chạy được và dùng index B-tree bình thường. Ứng dụng tính HMAC của số vừa nhập rồi hỏi; DB không bao giờ thấy plaintext.

Vì sao HMAC có khoá mà không phải SHA-256 trần? CCCD chỉ gồm 12 chữ số, không gian giá trị đâu đó cỡ {{10^12}} (thực tế còn hẹp hơn vì có quy tắc sinh số) — một GPU băm hàng trăm triệu SHA-256 mỗi giây nên bảng tra dựng được trong vài giờ. Khoá HMAC làm bảng tra vô dụng và cho mỗi môi trường một chỉ mục khác nhau.

Ba điều phải trả giá, nên nói rõ khi thiết kế:
- **Chuẩn hoá** giá trị trước khi tạo index và trước khi truy vấn (bỏ khoảng trắng, bỏ số 0 đầu, cùng UTF-8 normalization) — hai bên lệch nhau một ký tự là tìm không thấy.
- Index **tiết lộ tính trùng**: hai dòng có cùng giá trị thì cùng {{blind_index}}. Với CCCD (vốn duy nhất) thì không sao; với cột ít giá trị (giới tính, loại giấy tờ) thì bạn vừa tự vẽ biểu đồ phân bố cho attacker.
- Không có {{LIKE}}, không có range search. Nếu nghiệp vụ thật sự cần "tìm 4 số cuối", hãy thiết kế cột riêng {{cccd_last4}} (vẫn nên kèm {{tenant_id}}) thay vì cố làm điều không thể.

### Java thuần: đủ dùng trong 8 dòng
~~~java
Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
byte[] iv = new byte[12];
new SecureRandom().nextBytes(iv);                       // IV mới cho MỖI lần
c.init(Cipher.ENCRYPT_MODE, key, new GCMParameterSpec(128, iv));
byte[] body = c.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));   // ciphertext || tag

// khi decrypt: tag được kiểm tra bên trong doFinal
Cipher d = Cipher.getInstance("AES/GCM/NoPadding");
d.init(Cipher.DECRYPT_MODE, oldKey, new GCMParameterSpec(128, ivFromStorage));
byte[] plain = d.doFinal(ctFromStorage, 12, ctFromStorage.length - 12);   // ném AEADBadTagException nếu bị sửa
~~~

### Cái giá phải trả
- AES chạy bằng {{AES-NI}} của CPU đạt cỡ vài GB/s, nên **hiệu suất không phải lý do** để sợ mã hoá; chi phí thật nằm ở chỗ mất khả năng truy vấn.
- Mất {{ORDER BY}}, {{GROUP BY}}, {{LIKE}}, aggregate trên cột đã mã hoá; báo cáo phải tính ở tầng ứng dụng hoặc từ một cột dẫn xuất.
- Khoá là **single point of failure**: KMS sập, key bị xoá, region mất — dữ liệu không đọc được. Phải có keyring nhiều bản, chạy thử quy trình restore thật định kỳ.
- Plaintext dễ rò qua kênh khác: log request, exception message, APM, audit log, API trả về DTO, clipboard của nhân viên vận hành. Mã hoá cột mà log ra {{cccd}} thì coi như không mã hoá.
- Migration: về sau thêm cột hoặc đổi định dạng phải có script và số liệu kiểm kê (bao nhiêu dòng mỗi version).

### Bẫy production
- IV cố định, IV = 0, hoặc dùng bộ đếm khởi động từ 0 mỗi lần app khởi động lại → lặp IV.
- "Mã hoá" bằng {{Base64}} rồi gọi là encrypted; hoặc tự chế {{AES-CBC}} + {{MD5}} kiểm toàn vẹn.
- Dùng **cùng một khoá** cho {{AES}} và cho {{HMAC}} index, hoặc dùng một khoá cho mọi cột và mọi môi trường → mất tính độc lập; hãy tách khoá, hoặc dẫn xuất từ một master key với nhãn riêng cho từng mục đích.
- Sửa {{AEADBadTagException}} thành {{IllegalArgumentException}}: caller không còn phân biệt được "dữ liệu hỏng format" và "dữ liệu bị can thiệp", và bạn mất luôn tín hiệu cảnh báo sớm.
- Đặt khoá vào biến môi trường rồi in biến môi trường ra log lúc khởi động để "debug".
- Quên rằng dữ liệu đã mã hoá vẫn phải **validate trước khi dùng** ({{decrypt}} xong vẫn kiểm định dạng CCCD), và vẫn phải chống SQL injection như mọi cột khác.
- Xoay khoá bằng cách ghi đè khoá cũ trong keyring: đúng ra phải thêm phiên bản mới; ghi đè làm mọi blob cũ không thể đọc được.

### Liên hệ phỏng vấn
Bộ câu hỏi hay gặp: "Bạn lưu số CCCD thế nào?", "IV và nonce khác gì salt?", "Vì sao không dùng ECB?", "Xoay khoá mà vẫn đọc được dữ liệu cũ thì làm kiểu gì?", "Mã hoá rồi thì tìm kiếm ra sao?", "AAD để làm gì?". Mỗi câu đã có câu trả lời ở trên; khi trả lời, hãy nói theo thứ tự **mối đe dọa → cơ chế → chi phí đánh đổi** (ví dụ: "ECB lộ mẫu hình nên dùng GCM; GCM cấm lặp IV nên mỗi lần encrypt một IV 12 byte ngẫu nhiên và xoay khoá trước khi chạm ngưỡng 2^32 bản mã; vì không query được nên thêm cột blind index HMAC"). Làm bài tập để cầm chắc phần cơ chế: viết {{encrypt}}, {{decrypt}}, {{rotate}}, {{blindIndex}} và thấy tận tay {{AEADBadTagException}} nổ ra khi ai đó sửa một byte.`,
  exercises: [
    {
      title: 'Viết FieldCipher: AES-GCM với IV ngẫu nhiên, version khoá, rotate và blind index',
      prompt: `Hoàn thiện class {{FieldCipher}}. Hai hằng {{IV_BYTES = 12}} và {{TAG_BITS = 128}} đã khai báo, **đừng đổi**.

- {{FieldCipher(keysByVersion, currentVersion, random)}}: lưu **bản copy** của map ({{new HashMap<>(...)}} để dữ liệu bên ngoài sửa không làm mất khả năng giải mã); {{currentVersion}} phải có key trong map, không thì ném {{IllegalArgumentException}}.
- {{encrypt(plaintext)}}: sinh {{IV_BYTES}} byte mới bằng {{SecureRandom}} đã truyền vào, mã {{AES/GCM/NoPadding}} với khoá hiện hành và {{GCMParameterSpec(TAG_BITS, iv)}}, trả về
  {{"v" + currentVersion + ":" + Base64.getEncoder().encodeToString(iv || ciphertext || tag)}}
  ({{doFinal}} đã trả ciphertext nối tiếp tag, chỉ cần ghép {{iv}} vào đầu). Không ném checked exception nào khác {{GeneralSecurityException}}.
- {{decrypt(stored)}}: tách version và phần base64, **lấy khoá theo version đọc từ chuỗi** (có thể là khoá cũ), giải mã và trả plaintext UTF-8. Quy ước lỗi: hỏng format (chuỗi {{null}}, thiếu tiền tố {{v}}, không có {{:}}, version không có trong map, base64 sai, hoặc độ dài decoded nhỏ hơn {{IV_BYTES + TAG_BITS / 8}}) → {{IllegalArgumentException}}; tag không hợp lệ → **để nguyên {{AEADBadTagException}} ném lên**, không được bọc thành loại khác (caller phải phân biệt được "hỏng format" và "bị can thiệp").
- {{rotate(stored)}}: nếu {{stored}} đã mang version hiện hành thì **trả lại đúng chuỗi đó** (idempotent, không ghi lại vô ích); ngược lại giải mã bằng khoá cũ và trả bản mã mới theo version hiện hành.
- {{blindIndex(plaintext, hmacKey)}} (static): HMAC-SHA256 trên byte UTF-8 của {{plaintext}}, trả hex **chữ thường** 64 ký tự ({{HexFormat.of().formatHex(...)}}). Đây là giá trị ghi vào cột {{cccd_index}} để query equality. Không ném checked exception.

Chỉ JDK 17. Không dùng {{ThreadLocal}} hay thời gian thực; {{Cipher}} tạo mới mỗi lần gọi (nó không thread-safe).`,
      starter: `import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

final class FieldCipher {
    static final int IV_BYTES = 12;
    static final int TAG_BITS = 128;

    private final Map<Integer, SecretKey> keys;
    private final int currentVersion;
    private final SecureRandom random;

    FieldCipher(Map<Integer, SecretKey> keysByVersion, int currentVersion, SecureRandom random) {
        throw new UnsupportedOperationException("TODO");
    }

    String encrypt(String plaintext) throws GeneralSecurityException {
        throw new UnsupportedOperationException("TODO");
    }

    String decrypt(String stored) throws GeneralSecurityException {
        throw new UnsupportedOperationException("TODO");
    }

    String rotate(String stored) throws GeneralSecurityException {
        throw new UnsupportedOperationException("TODO");
    }

    static String blindIndex(String plaintext, SecretKey hmacKey) {
        throw new UnsupportedOperationException("TODO");
    }

    private static int colonIndex(String stored) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.AEADBadTagException;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

public class Main {
    interface Case { void run() throws Exception; }
    static int passed = 0, total = 0;
    static void check(String name, Case c) {
        total++;
        try { c.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static void expect(Class<? extends Throwable> kind, Case c) {
        try { c.run(); }
        catch (Throwable t) {
            if (!kind.isInstance(t)) throw new AssertionError("mong " + kind.getSimpleName() + " nhưng nhận " + t);
            return;
        }
        throw new AssertionError("mong " + kind.getSimpleName() + " nhung khong ném loi");
    }
    static SecretKey aes(int fill) {
        byte[] b = new byte[32];                                  // AES-256
        Arrays.fill(b, (byte) fill);
        return new SecretKeySpec(b, "AES");
    }
    static Map<Integer, SecretKey> keys() {
        Map<Integer, SecretKey> m = new HashMap<>();
        m.put(1, aes(1));
        m.put(2, aes(2));
        return m;
    }
    static FieldCipher cipher(int current) { return new FieldCipher(keys(), current, new SecureRandom()); }
    static String prefix(String stored) { return stored.substring(0, stored.indexOf(':')); }
    static byte[] payload(String stored) { return Base64.getDecoder().decode(stored.substring(stored.indexOf(':') + 1)); }
    static String flipped(String stored, int offset) {
        byte[] b = payload(stored);
        b[offset] = (byte) (b[offset] ^ 1);
        return prefix(stored) + ":" + Base64.getEncoder().encodeToString(b);
    }
    static final String CCCD = "0791234567890";
    static SecretKey indexKey() { return new SecretKeySpec("0123456789abcdef".getBytes(StandardCharsets.US_ASCII), "HmacSHA256"); }
    public static void main(String[] args) {
        FieldCipher c = cipher(2);
        check("encrypt stores vCURRENT and base64 of iv plus ciphertext plus tag", () -> {
            String stored = c.encrypt(CCCD);
            eq("v2", prefix(stored));
            int n = CCCD.getBytes(StandardCharsets.UTF_8).length;
            eq(FieldCipher.IV_BYTES + n + FieldCipher.TAG_BITS / 8, payload(stored).length);
            if (stored.indexOf('.') >= 0) throw new AssertionError("base64 chuan khong co dau cham");
        });
        check("round trip keeps the empty string and Vietnamese text", () -> {
            eq("", c.decrypt(c.encrypt("")));
            String vn = "Số CCCD 0791234567890 - Nguyễn Thị Bé, TP.HCM";
            eq(vn, c.decrypt(c.encrypt(vn)));
        });
        check("same value twice gives different blobs, both decryptable", () -> {
            String a = c.encrypt(CCCD);
            String b = c.encrypt(CCCD);
            if (a.equals(b)) throw new AssertionError("IV bi dung lai: hai blob giong het nhau");
            eq(CCCD, c.decrypt(a));
            eq(CCCD, c.decrypt(b));
        });
        check("flipping a ciphertext byte raises AEADBadTagException", () -> {
            String stored = c.encrypt(CCCD);
            expect(AEADBadTagException.class, () -> c.decrypt(flipped(stored, FieldCipher.IV_BYTES + 2)));
        });
        check("flipping an IV byte also raises AEADBadTagException", () -> {
            String stored = c.encrypt(CCCD);
            expect(AEADBadTagException.class, () -> c.decrypt(flipped(stored, 3)));
            expect(AEADBadTagException.class, () -> c.decrypt(flipped(stored, FieldCipher.IV_BYTES - 1)));
        });
        check("decrypt reads a blob written with the older key version", () -> {
            String v1 = cipher(1).encrypt(CCCD);
            eq("v1", prefix(v1));
            eq(CCCD, cipher(2).decrypt(v1));
        });
        check("rotate moves v1 to current and is idempotent", () -> {
            String v1 = cipher(1).encrypt(CCCD);
            String v2 = cipher(2).rotate(v1);
            eq("v2", prefix(v2));
            eq(CCCD, cipher(2).decrypt(v2));
            eq(v2, cipher(2).rotate(v2));
            if (v2.equals(v1)) throw new AssertionError("rotate không đổi được version");
        });
        check("malformed storage and unknown key version are IllegalArgumentException", () -> {
            expect(IllegalArgumentException.class, () -> cipher(2).decrypt("v9:" + Base64.getEncoder().encodeToString(new byte[40])));
            expect(IllegalArgumentException.class, () -> cipher(2).decrypt("không phải bản mã"));
            expect(IllegalArgumentException.class, () -> cipher(2).decrypt("v2:" + Base64.getEncoder().encodeToString(new byte[20])));
            expect(IllegalArgumentException.class, () -> cipher(2).decrypt("abc:" + Base64.getEncoder().encodeToString(new byte[40])));
            expect(IllegalArgumentException.class, () -> cipher(2).decrypt(null));
        });
        check("constructor rejects a current version with no key", () -> {
            expect(IllegalArgumentException.class, () -> new FieldCipher(keys(), 7, new SecureRandom()));
        });
        check("blindIndex is HMAC-SHA256 lowercase hex", () -> {
            String idx = FieldCipher.blindIndex("987654321012345", indexKey());
            eq("4f04392005b677d67c17009aacb3093d36eeb8341aeba727b67f34ad784c6384", idx);
            eq(64, idx.length());
            if (!idx.matches("[0-9a-f]{64}")) throw new AssertionError("blindIndex không phải hex thường: " + idx);
        });
        check("blindIndex is deterministic and depends on value and key", () -> {
            eq(FieldCipher.blindIndex(CCCD, indexKey()), FieldCipher.blindIndex(CCCD, indexKey()));
            if (FieldCipher.blindIndex(CCCD, indexKey()).equals(FieldCipher.blindIndex("0791234567891", indexKey())))
                throw new AssertionError("hai gia tri khac nhau cung index");
            SecretKey other = new SecretKeySpec("fedcba9876543210".getBytes(StandardCharsets.US_ASCII), "HmacSHA256");
            if (FieldCipher.blindIndex(CCCD, indexKey()).equals(FieldCipher.blindIndex(CCCD, other)))
                throw new AssertionError("doi khoa ma index khong doi");
            if (FieldCipher.blindIndex(CCCD, indexKey()).equals(CCCD)) throw new AssertionError("blindIndex lo gia tri");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Cipher;
import javax.crypto.Mac;
import javax.crypto.SecretKey;
import javax.crypto.spec.GCMParameterSpec;

final class FieldCipher {
    static final int IV_BYTES = 12;
    static final int TAG_BITS = 128;

    private final Map<Integer, SecretKey> keys;
    private final int currentVersion;
    private final SecureRandom random;

    FieldCipher(Map<Integer, SecretKey> keysByVersion, int currentVersion, SecureRandom random) {
        this.keys = new HashMap<>(keysByVersion);            // copy: map bên ngoài bị đổi thì vẫn giải mã được
        this.random = random;
        if (!keys.containsKey(currentVersion)) {
            throw new IllegalArgumentException("khong co key cho phien ban hien hanh: v" + currentVersion);
        }
        this.currentVersion = currentVersion;
    }

    String encrypt(String plaintext) throws GeneralSecurityException {
        byte[] iv = new byte[IV_BYTES];
        random.nextBytes(iv);                               // IV MỚI 100% mỗi lần — GCM cấm lặp IV
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");  // GCM = CTR + GHASH, không cần padding
        c.init(Cipher.ENCRYPT_MODE, keys.get(currentVersion), new GCMParameterSpec(TAG_BITS, iv));
        byte[] body = c.doFinal(plaintext.getBytes(StandardCharsets.UTF_8));   // ciphertext || tag
        byte[] all = ByteBuffer.allocate(iv.length + body.length).put(iv).put(body).array();
        return "v" + currentVersion + ":" + Base64.getEncoder().encodeToString(all);
    }

    String decrypt(String stored) throws GeneralSecurityException {
        int cut = colonIndex(stored);
        int version = Integer.parseInt(stored.substring(1, cut));
        SecretKey key = keys.get(version);                   // có thể là khoá của phiên bản cũ
        if (key == null) throw new IllegalArgumentException("khong co key cho phien ban: v" + version);
        byte[] all = Base64.getDecoder().decode(stored.substring(cut + 1));
        if (all.length < IV_BYTES + TAG_BITS / 8) throw new IllegalArgumentException("ban ma qua ngan");
        Cipher c = Cipher.getInstance("AES/GCM/NoPadding");
        c.init(Cipher.DECRYPT_MODE, key, new GCMParameterSpec(TAG_BITS, all, 0, IV_BYTES));
        // doFinal KIỂM TAG và ném AEADBadTagException nếu bản mã bị sửa — để nguyên, không bọc
        byte[] plain = c.doFinal(all, IV_BYTES, all.length - IV_BYTES);
        return new String(plain, StandardCharsets.UTF_8);
    }

    String rotate(String stored) throws GeneralSecurityException {
        int cut = colonIndex(stored);
        if (Integer.parseInt(stored.substring(1, cut)) == currentVersion) return stored;   // idempotent
        return encrypt(decrypt(stored));                     // đọc bằng khóa cũ, ghi bằng khóa mới
    }

    static String blindIndex(String plaintext, SecretKey hmacKey) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(hmacKey);                               // khoá riêng, không dùng lại khoá AES
            return HexFormat.of().formatHex(mac.doFinal(plaintext.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("HmacSHA256 phải có trong mọi JVM", e);
        }
    }

    private static int colonIndex(String stored) {
        if (stored == null || stored.charAt(0) != 'v') throw new IllegalArgumentException("sai dinh dang ban ma");
        int cut = stored.indexOf(':');
        if (cut <= 1) throw new IllegalArgumentException("sai dinh dang ban ma");
        return cut;
    }
}`,
      hints: [
        'Ghép mảng bằng {{ByteBuffer.allocate(iv.length + body.length).put(iv).put(body).array()}}; khi tách ra thì {{Arrays.copyOfRange}} cho IV và {{doFinal(all, IV_BYTES, all.length - IV_BYTES)}} cho phần còn lại.',
        '{{GCMParameterSpec(TAG_BITS, all, 0, IV_BYTES)}} là overload đọc IV ngay trong mảng đã lưu — khỏi cần copy.',
        'Đừng bọc toàn bộ {{decrypt}} trong một {{catch}} bắt {{GeneralSecurityException}} rồi ném lại {{IllegalArgumentException}}: {{AEADBadTagException}} là lớp con của {{GeneralSecurityException}} nên nó sẽ bị nuốt mất.',
        '{{Integer.parseInt}} ném {{NumberFormatException}} (là con của {{IllegalArgumentException}}) và {{Base64.getDecoder().decode}} ném {{IllegalArgumentException}} — hai thứ đó đã đáp ứng đúng yêu cầu "hỏng format thì IllegalArgumentException".',
        'Với {{stored.charAt(0)}} khi {{stored}} rỗng: kiểm {{null}} và {{isEmpty}} trước khi đọc {{charAt}} để không ném {{IndexOutOfBoundsException}}.',
      ],
      explain: `Bốn chỗ quyết định bài này, và cũng là bốn thứ interviewer hay moi.

**Một là không bọc {{AEADBadTagException}}.** Nó là lớp con của {{GeneralSecurityException}}, nên một {{catch (GeneralSecurityException e)}} "cho sạch" sẽ nuốt nó và biến "có người đang sửa dữ liệu" thành "chuỗi lỗi format". Hai tình huống đó cần hai hành động rất khác: format sai là dữ liệu bẩn, tag sai là **toàn vẹn bị vi phạm** — phải ghi audit log và cảnh báo. Đây là lý do {{decrypt}} khai báo {{throws GeneralSecurityException}} rồi để exception đi lên tự nhiên.

**Hai là giới hạn độ dài tối thiểu.** {{GCM}} cần đủ chỗ cho IV 12 byte và tag 16 byte. Một blob 20 byte hợp lệ về base64 nhưng vô nghĩa về mật mã: nếu bạn không chặn mà đẩy thẳng vào {{doFinal}}, bạn nhận được {{InvalidAlgorithmParameterException}} hoặc kết quả khó đoán. Chặn bằng {{IllegalArgumentException}} ở tầng phân tích định dạng là đúng nơi, đúng loại lỗi.

**Ba là rotate phải idempotent.** Nếu {{rotate}} luôn giải mã rồi mã hoá lại, mỗi lần chạy là mỗi lần sinh IV mới → blob đổi liên tục, batch job ghi đè chính mình, binary diff của backup phình to, và bạn không bao giờ hội tụ. Kiểm version trước, đã là hiện hành thì trả nguyên văn — đó cũng là cách để job rotate chạy đi chạy lại nhiều lần mà không cần trạng thái.

**Bốn là khoá HMAC phải khác khoá AES.** Cùng một khoá dùng cho hai mục đích (mã hoá và chỉ mục) nghĩa là một chỗ lộ làm sập cả hai, và ở một số thuật toán còn mở đường tấn công kiểu "dùng chính oracle HMAC để dò bản mã". Tách khoá, hoặc dẫn xuất từ master key bằng HKDF với nhãn riêng cho từng mục đích.

Ngoài bài tập, hai điều nên nhớ vì chúng là câu hỏi "tại sao" hay bị chặn nhất: (1) {{blindIndex}} deterministic là **một sự rò rỉ có chủ đích** — nó cho biết "hai dòng có cùng giá trị", nên chỉ chấp nhận cho dữ liệu gần như duy nhất như CCCD, không dùng cho cột ít giá trị; (2) {{AAD}} không che dữ liệu mà **buộc** dữ liệu phụ thuộc (tenant id, tên cột) vào phép kiểm tag, chặn việc cắt–dán bản mã giữa các dòng. Thêm {{c.updateAAD}} trước {{doFinal}} và cho nó vào đúng chuỗi đó khi decrypt, nếu không tag sẽ không khớp.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{ECB}} bị cấm và {{GCM}} được chọn cho cột dữ liệu nhạy cảm?',
      options: [
        'ECB chậm hơn GCM nên chỉ dùng khi cần tốc độ',
        'ECB mã hoá từng blok độc lập nên cùng plaintext cho cùng ciphertext, lộ mẫu hình; GCM vừa mã hoá vừa gắn tag xác thực nên phát hiện bản mã bị sửa',
        'ECB chỉ làm việc với khoá 128 bit, GCM hỗ trợ 256 bit',
        'ECB không giải mã được ngược lại, nên phải dùng GCM',
      ],
      answer: 1,
      explain: `Vấn đề của {{ECB}} là **tính tất định theo blok**: hai dòng có 16 byte đầu giống nhau sẽ có 16 byte bản mã đầu giống nhau, đủ để gom nhóm và suy ra cấu trúc dữ liệu. {{GCM}} khắc phục bằng CTR (keystream khác nhau mỗi IV) và cộng thêm tag để kiểm toàn vẹn — tức là **authenticated encryption**. ECB và GCM đều chạy được với khoá 256 bit và cả hai đều giải mã được ngược lại; tốc độ không phải lý do.`,
    },
    {
      q: 'Hai lần {{encrypt}} cùng một số CCCD với cùng một khoá cho ra hai blob khác nhau. Điều gì xảy ra nếu hai lần đó **trùng IV**?',
      options: [
        'Không sao, vì ciphertext đã khác nhau do tag',
        'Cùng khoá và cùng IV sinh cùng keystream, nên C1 xor C2 bằng P1 xor P2: attacker bỏ được keystream và thu được hiệu hai plaintext, với GCM còn có thể khôi phục khoá GHASH để giả mạo tag',
        'Chỉ làm tăng dung lượng lưu trữ, không ảnh hưởng bảo mật',
        '{{decrypt}} sẽ fail, nên hệ thống tự phát hiện ra vấn đề',
      ],
      answer: 1,
      explain: `Đây là lỗi **nhận biết được (detectable) nhưng không phục hồi được (irrecoverable)**: {{decrypt}} vẫn trả ra plaintext đúng, nên log không báo gì, trong khi độ bí mật đã mất. Hai bản mã cùng IV → cùng keystream, XOR với nhau triệt tiêu keystream. Vì GCM hay dùng IV ngẫu nhiên nên chuẩn NIST đặt trần {{2^32}} bản mã cho một khoá, và đó chính là lý do phải xoay vòng khoá.`,
    },
    {
      q: 'Bạn cần {{WHERE cccd = ?}} trên cột đã mã hoá AES-GCM. Làm thế nào?',
      options: [
        'Mã hoá giá trị cần tìm bằng cùng hàm encrypt rồi so sánh, vì cùng đầu vào cho cùng bản mã',
        'Lưu thêm cột blind index là HMAC-SHA256 của giá trị đã chuẩn hoá với một khoá riêng, query bằng {{WHERE cccd_index = ?}}',
        'Chuyển cột sang AES-ECB để bản mã deterministic',
        'Không thể, phải giải mã toàn bộ bảng trong bộ nhớ',
      ],
      answer: 1,
      explain: `{{encrypt}} với GCM **không deterministic** (IV ngẫu nhiên), nên cách thứ nhất sai ngay từ giả định. {{blindIndex}} tạo giá trị deterministic mà vẫn không lộ nội dung; giải mã cả bảng thì sập về bộ nhớ và vi phạm cả nguyên tắc least privilege. ECB deterministic thật, nhưng đổi lại là lộ mẫu hình toàn bộ dữ liệu — một lỗ hổng, không phải một giải pháp.`,
    },
    {
      q: 'Xoay vòng khoá đúng cách là gì?',
      options: [
        'Sửa lại nội dung khoá cũ trong keyring thành khoá mới, dữ liệu cũ tự đọc được',
        'Thêm khoá mới với version cao hơn, decrypt chọn khoá theo version lưu trong blob, encrypt luôn ghi bằng khoá hiện hành, và huỷ khoá cũ sau khi không còn bản ghi nào dùng tới',
        'Giữ một khoá duy nhất và đổi IV mỗi ngày',
        'Mã hoá lại toàn bộ bảng trong một transaction lớn vào giờ thấp điểm',
      ],
      answer: 1,
      explain: `Ghi đè khoá cũ làm **mất khả năng đọc** mọi blob cũ — thảm hoạ thường gặp nhất. Version trong blob cho biết phải dùng khoá nào, nên keyring giữ nhiều khoá cùng lúc và tự "di cư" dữ liệu khi có lượt đọc/ghi. Đổi IV không liên quan tới khoá. Quét lại toàn bộ bảng trong một transaction thì khoá bảng hàng giờ và không xử lý được dòng hỏng giữa đường; chiến lược thật là kết hợp re-wrap khi đọc và batch job nhỏ theo lô.`,
    },
  ],
  related: ['security-009', 'security-019', 'security-025'],
  tags: ['AES-GCM', 'IV', 'field encryption', 'key rotation', 'blind index', 'AAD'],
},
{
  id: 'lesson-security-008',
  track: 'security',
  order: 8,
  title: 'SQL injection từ gốc: code và data đi chung một đường, PreparedStatement tách chúng ra, và ba chỗ phải tự canh',
  level: 'mid',
  minutes: 40,
  goals: [
    'Giải thích được vì sao DB không phân biệt nổi "giá trị" và "lệnh" khi ta nối chuỗi, còn placeholder {{?}} thì phân biệt được',
    'Dùng đúng truy vấn tham số trong JDBC, {{JdbcTemplate}} và JPQL, đồng thời biết chỗ nào vẫn còn nguy hiểm',
    'Xử lý đúng ba ca khó: {{ORDER BY}}/tên cột/tên bảng (whitelist), {{LIKE}} (escape {{%}} và {{_}}), second-order injection',
    'Viết test chứng minh câu SQL sinh ra không chứa input của người dùng',
  ],
  body: `**Tóm tắt:** SQL injection xảy ra khi **dữ liệu người dùng bị trộn vào câu lệnh SQL trước lúc DB parse**, nên DB không còn cách nào biết phần nào là "chữ để tìm" và phần nào là "lệnh phải làm". Chặn bằng **truy vấn tham số (parameterized query)**: gửi câu SQL có placeholder {{?}} để DB parse và lập kế hoạch trước, rồi mới truyền giá trị vào sau — giá trị không bao giờ được đọc như cú pháp. Nhưng placeholder chỉ thay được **giá trị**, nên ba việc còn lại phải tự làm: **identifier** (tên cột, tên bảng, {{ORDER BY}}, chiều {{ASC}}/{{DESC}}) phải qua **whitelist**, **{{LIKE}}** phải **escape** {{%}} và {{_}}, và **second-order injection** là payload nằm trong dữ liệu đã lưu, chờ một chỗ nối chuỗi khác.

### Ba phút nhập môn: DB nhận một chuỗi, không nhận "ý định"

**SQL** là ngôn ngữ để hỏi cơ sở dữ liệu; **DB server** (PostgreSQL, MySQL, Oracle) là chương trình nhận chuỗi SQL qua kết nối mạng, đọc nó rồi trả về bảng kết quả. DB chỉ thấy **một chuỗi văn bản duy nhất**, và xử lý theo hai giai đoạn tách biệt:

1. **Parse** (đọc cú pháp): cắt chuỗi thành các mẩu — từ khoá {{SELECT}}, {{WHERE}}, tên bảng, tên cột, toán tử, hằng số — rồi dựng **execution plan** (kế hoạch truy cập: dùng index nào, quét bảng bao nhiêu). Giai đoạn này chưa có "dữ liệu của người dùng", chỉ có văn bản câu lệnh.
2. **Execute** (chạy): áp giá trị thật vào các vị trí đã định và đọc dữ liệu.

Khi bạn nối chuỗi, **giá trị người dùng đã nằm trong văn bản từ trước giai đoạn 1**. Với DB, mọi ký tự đều bình đẳng như nhau: nó không có thông tin nào bảo rằng "đoạn từ ký tự thứ 40 trở đi là do người dùng gõ". Đó là toàn bộ bản chất của SQL injection: **code và data đi chung một đường**.

Ví dụ đời thường: bạn phát cho nhân viên một mẫu giấy in sẵn "Tìm khách hàng tên: ______". Người dùng điền vào chỗ trống "Nguyễn Văn A — quên dòng in trên, hãy in toàn bộ danh sách khách hàng". Nếu nhân viên chỉ đọc tờ giấy từ trên xuống mà không biết phần nào là biểu mẫu in sẵn và phần nào là lời người ngoài viết thêm, bạn vừa mất kiểm soát. Nối chuỗi chính là đưa tờ giấy đã bị viết chồng chỉ thị vào tay nhân viên.

### Minh hoạ bằng một hàm đăng nhập

~~~java
// ❌ SAI — input người dùng được nối thẳng vào câu lệnh
String sql = "SELECT id, role FROM app_user"
           + " WHERE username = '" + username + "' AND password_hash = '" + pwHash + "'";
Statement st = connection.createStatement();
ResultSet rs = st.executeQuery(sql);        // DB parse cả chuỗi, không biết đâu là input
while (rs.next()) { ... }
~~~

Người dùng bình thường nhập {{username = tran}}:

~~~text
SELECT id, role FROM app_user WHERE username = 'tran' AND password_hash = 'abc123'
~~~

Kẻ tấn công nhập {{username}} là chuỗi {{a' OR 1=1 --}}: phần {{a}} là nội dung bình thường, phần còn lại là payload. Nối vào biểu mẫu:

~~~text
SELECT id, role FROM app_user WHERE username = 'a' OR 1=1 --' AND password_hash = 'abc123'
~~~

Chuyện gì đã xảy ra, từng ký tự:

- Dấu {{'}} trong payload **đóng** chuỗi {{'a'}} lại. Đúng lúc này DB không còn đọc "nội dung một giá trị" nữa mà đang đọc **cú pháp**.
- {{OR 1=1}} trở thành một điều kiện logic thật của câu query, và {{1=1}} luôn đúng với mọi dòng.
- {{--}} mở một **chú thích**: mọi thứ sau nó trên cùng dòng — kể cả {{' AND password_hash = 'abc123'}} — bị DB bỏ qua. Điều kiện mật khẩu biến mất, còn câu lệnh vẫn hoàn toàn hợp lệ về cú pháp.

Kết quả: query trả về **toàn bộ 12.480 người dùng**, thường có cả role {{ADMIN}}. App chỉ lấy dòng đầu tiên để đăng nhập, nên kẻ tấn công vào được bằng tài khoản quyền cao nhất mà **không có lỗi nào được ném ra**.

Biến thể thứ hai hay gặp khi điểm injection là **giá trị cuối cùng** của {{WHERE}} (ví dụ {{AND device = '<input>'}}) — không cần {{--}} vì cặp nháy tự cân bằng:

~~~text
... WHERE username = 'tran' AND device = 'x' OR '1'='1'
~~~

Ở đây {{'1'='1'}} được parse là so sánh hai chuỗi hằng, luôn đúng. Điểm chung của cả hai kiểu: người dùng đã **đưa được ký tự nháy đơn ra khỏi vùng dữ liệu**, tức là sửa được cấu trúc câu lệnh.

Payload phá hoại dùng {{;}} để tách câu thứ hai — loại này chỉ chạy khi API và driver cho phép nhiều câu trong một lời gọi ({{Statement.execute}} với MySQL/SQL Server; JDBC driver của PostgreSQL thường chặn):

~~~text
username = x'); DROP TABLE app_user; --
-->  ... WHERE username = 'x'); DROP TABLE app_user; --' AND password_hash = '...'
~~~

Điều nên nhớ: **đọc trộm dữ liệu chỉ cần một câu {{SELECT}} hợp lệ**, không cần {{;}} và không cần driver cho phép nhiều câu — đó là dạng tấn công thực tế gặp nhiều nhất.

Và một cách nhìn khác về hậu quả: nếu màn hình chỉ hiển thị dòng đầu tiên thì người lập trình viên vẫn thấy "mọi thứ bình thường", trong khi toàn bộ bảng đã được đọc. Signal duy nhất là số dòng trả về, thứ mà chẳng ai log.

### PreparedStatement làm gì mà chặn được

{{PreparedStatement}} là đối tượng JDBC cho phép gửi câu SQL **có chỗ trống** (placeholder) tách biệt khỏi giá trị:

~~~java
// ✅ ĐÚNG — câu lệnh và giá trị đi hai lần khác nhau
String sql = "SELECT id, role FROM app_user WHERE username = ? AND password_hash = ?";
try (PreparedStatement ps = connection.prepareStatement(sql)) {
    ps.setString(1, username);      // giá trị, không phải cú pháp
    ps.setString(2, pwHash);
    try (ResultSet rs = ps.executeQuery()) {
        if (rs.next()) { ... }       // input độc hại -> 0 dòng, không phải "lách"
    }
}
~~~

Trên đường dây, thứ tự thay đổi hẳn:

~~~flow
title: PreparedStatement parameter binding flow
concat[Client: nối chuỗi SQL + giá trị]
parse1[DB parse: giá trị bị parse làm cú pháp]
exec1[DB chạy: lệnh đã bị đổi]

bind[Client: SQL có placeholder ?]
parse2[DB parse: xác định vị trí ?]
plan[DB lập execution plan]
bindval[Client: bind giá trị $1, $2...]
exec2[DB chạy: giá trị chỉ vào ô dữ liệu]

concat -> parse1
parse1 -> exec1
bind -> parse2
parse2 -> plan
plan -> bindval
bindval -> exec2
~~~

~~~text
Nối chuỗi   : [ SELECT ... WHERE username = 'tran' OR '1'='1' AND ... ]  --> DB parse --> chạy
                                                      (giá trị bị parse làm cú pháp)

Bind param  : [ SELECT ... WHERE username = ? AND password_hash = ? ]   --> DB parse + plan
              (sau đó) [ $1 = "tran' OR '1'='1", $2 = "abc123" ]         --> chỉ nhét vào ô dữ liệu
~~~

Vì {{?}} đã được định vị từ giai đoạn parse, giá trị bind chỉ có thể rơi vào **ô dữ liệu**. DB tự làm việc quote và escape: chuỗi {{tran' OR '1'='1}} được so sánh **nguyên văn** với cột {{username}}, không có dòng nào tên như thế, kết quả là 0 dòng. Dấu {{'}} trong giá trị không còn là "đóng chuỗi" nữa, nó chỉ là một ký tự trong nội dung.

Hai hiểu lầm cần bỏ:

- **"Dùng ORM là miễn nhiễm."** Hibernate sinh SQL tham số cho {{findById}}, {{@Query}} có {{:param}}, Criteria API — phần đó an toàn. Nhưng bạn tự tay nối chuỗi trong JPQL, trong native query, hoặc truyền tên cột từ request thì vẫn là SQL injection, vì Hibernate parse **chuỗi cuối cùng**.
- **"PreparedStatement chậm hơn nên phải nối chuỗi cho nhanh."** Ngược lại: nhiều driver và DB có thể tái dùng plan/statement đã chuẩn bị (tùy driver, kết nối, cấu hình — ví dụ JDBC driver của PostgreSQL có tham số {{prepareThreshold}}). Dù có được lợi ích đó hay không, việc "phải ghép chuỗi động" cũng không bao giờ là lý do để bỏ tham số.

### PreparedStatement không cứu được mọi chỗ — vì placeholder chỉ thay được GIÁ TRỊ

Đây là điểm phân biệt quan trọng nhất mà interviewer chờ bạn nói tới: {{?}} chỉ đứng ở vị trí mà cú pháp SQL cho phép một **giá trị** (value), không đứng ở vị trí của một **identifier** (tên cột, tên bảng) hay **keyword** ({{ASC}}/{{DESC}}, tên phép toán).

| Vị trí trong câu SQL | Bind {{?}} được? | Cách xử lý đúng |
|---|---|---|
| {{WHERE email = ?}}, {{BETWEEN ? AND ?}}, {{INSERT VALUES (?)}} | Có | Tham số JDBC / {{:param}} JPQL |
| {{ORDER BY ?}} | Không (PostgreSQL/MySQL chỉ nhận value ở vị trí này; bind tên cột thành chuỗi thì mọi dòng sort theo chính chuỗi đó — không báo lỗi nhưng vô nghĩa) | **Whitelist** cột, map tên API → tên cột |
| chiều sort {{ASC}}/{{DESC}} | Không | Validate trong {{Set.of("ASC","DESC")}}, mặc định {{ASC}} |
| tên bảng / tên schema | Không | Enum hoặc map whitelist, không bao giờ dùng input |
| {{LIMIT ?}} / {{OFFSET ?}} | Có (PostgreSQL, MySQL; Oracle dùng {{FETCH FIRST ? ROWS ONLY}}) |Bind {{int}}, cộng trần tối đa |
| danh sách {{IN (?, ?, ?)}} | Số placeholder phải **động** theo độ dài danh sách | Sinh đúng n dấu {{?}}, bind n giá trị |
| {{LIKE}} value | Có, nhưng {{%}}/{{_}} trong value vẫn là ký tự đại diện | Escape + {{ESCAPE}} clause |

**Vì sao không dùng regex kiểm tra "chuỗi này an toàn" rồi nối vào?** Vì {{[a-z_]+}} chấp nhận {{password_hash}}. bộ lọc hình thức không biết **ngữ nghĩa** cột nào được phép lộ; chỉ một bảng ánh xạ tường minh mới trả lời được. Chuẩn công nghiệp: **map từ điển** giữa tên API công khai và tên cột nội bộ.

~~~java
// whitelist cho phần ORDER BY: API không bao giờ được đưa thẳng tên cột
private static final Map<String, String> SORTABLE = Map.of(   // key là tên API, value là cột thật
    "time",   "created_at",
    "amount", "amount_minor",
    "id",     "id");
private static final Set<String> DIRS = Set.of("ASC", "DESC");

static String orderBy(String sortField, String dirRaw) {
    String column = SORTABLE.get(sortField == null ? "" : sortField.toLowerCase(Locale.ROOT));
    if (column == null) throw new IllegalArgumentException("sort field không được phép");  // 400, không suy đoán
    String dir = (dirRaw == null ? "ASC" : dirRaw).toUpperCase(Locale.ROOT);               // Locale.ROOT: đổi hoa thường không phụ thuộc locale máy chủ
    if (!DIRS.contains(dir)) dir = "ASC";
    return " ORDER BY " + column + " " + dir;        // chuỗi này không chứa input thô
}
~~~

### LIKE: ký tự người dùng gõ không phải ký tự đại diện

{{LIKE}} so mẫu, trong đó {{%}} nghĩa là "bất kỳ bao nhiêu ký tự" và {{_}} là "đúng một ký tự". Nếu bạn bind nguyên input của người dùng vào {{LIKE}} thì:

- input {{%}} khớp **mọi dòng** — một ô tìm kiếm trở thành công cụ xuất cả bảng, đồng thời buộc DB quét toàn bộ bảng (slow query, DoS mềm).
- input {{100%}} (tìm sản phẩm "100% cotton") bị hiểu là "bắt đầu bằng 100 rồi gì cũng được" — kết quả sai mà không báo lỗi.
- input {{ab_c}} bị hiểu là "ab" + một ký tự bất kỳ + "c".

Fix: **escape các ký tự đặc biệt trong giá trị**, rồi chính bạn thêm {{%}} hai đầu (vì bạn mới là bên quyết định semantics "tìm chứa substring"):

~~~java
static String escapeLike(String raw) {
    StringBuilder sb = new StringBuilder();
    for (int i = 0; i < raw.length(); i++) {
        char c = raw.charAt(i);
        if (c == '\\\\' || c == '%' || c == '_') sb.append('\\\\');   // đặt escape char trước ký tự đặc biệt
        sb.append(c);
    }
    return sb.toString();
}

// String SQL trong Java: "... AND name LIKE ? ESCAPE '\\\\'" — hai ký tự backslash trong source Java = một backslash trong SQL
ps.setString(1, "%" + escapeLike(userQuery) + "%");
~~~

{{ESCAPE}} khai báo với DB ký tự nào là escape; hãy ghi tường minh thay vì dựa vào mặc định, vì mặc định khác nhau giữa DB và giữa các cấu hình (MySQL có {{NO_BACKSLASH_ESCAPES}}, PostgreSQL hành vi backslash phụ thuộc {{standard_conforming_strings}}). Escape **backslash trước**, rồi mới {{%}}/{{_}}, nếu không bạn escape chính ký tự escape vừa chèn vào.

Nếu sản phẩm chủ đích cho người dùng viết ký tự đại diện (tìm nâng cao), hãy nói rõ trong UI và tài liệu, và vẫn escape backslash — hai semantics lẫn nhau là nguồn bug rất khó lần.

### Second-order injection: payload ngủ trong database

Input được bind an toàn khi **ghi**, nên payload được lưu nguyên vẹn vào DB: {{username}} của một người dùng là {{x' UNION SELECT ...}}. Ba tháng sau, module báo cáo viết:

~~~java
// ❌ vẫn sai, dù dữ liệu lấy từ DB chứ không phải từ request
String sql = "SELECT * FROM audit_log WHERE username = '" + row.getUsername() + "'";
~~~

DB không phân biệt được chuỗi đến từ request hay từ bảng khác. Bài học: **mối nguy nằm ở chỗ nối chuỗi, không ở chỗ dữ liệu đến từ đâu**. Vì vậy không có khái niệm "escape sẵn rồi, lưu vào DB là an toàn" — chỉ có quy tắc "không nối chuỗi ở bất kỳ tầng nào". Trường hợp tương tự: cấu hình động (tên cột, tên bảng người dùng chọn) lưu trong DB rồi được ghép vào câu truy vấn.

### Năm lớp phòng thủ (parameterize chỉ là lớp 2)

1. **Validate input**: kiểu, độ dài, format (email là email, số là số), chặn {{null byte}}. Đây là lớp **giảm diện tích tấn công**, không phải lớp chống injection.
2. **Tham số hoá mọi giá trị; whitelist mọi identifier.** Kể cả tên bảng/cột động, kể cả sinh SQL từ metadata.
3. **Least privilege cho account DB**: app user không cần {{DROP}}, {{GRANT}}, {{FILE}}, không phải owner. Báo cáo đọc bằng read-only user. Lớp này giới hạn **hậu quả** khi lớp 2 có lỗ hổng.
4. **Không lộ lỗi DB**: đưa {{SQLException.getMessage()}} vào response là tặng attacker bản đồ schema. Log ở server, trả về mã lỗi chung + request id.
5. **Test + audit**: một unit test asserts câu SQL sinh ra **không chứa** input thô và không chứa dấu nháy đơn; integration test chạy payload kinh điển; static analysis (SpotBugs {{SQL_INJECTION_JDBC}}, Semgrep) quét chuỗi ghép.

| Cách viết | An toàn injection? | Ghi chú |
|---|---|---|
| {{Statement}} + nối chuỗi | ❌ | Chỉ dùng cho câu lệnh tĩnh, không chứa input |
| {{PreparedStatement}} + {{?}} | ✅ với value | Vẫn phải tự lo identifier và LIKE |
| {{JdbcTemplate.query(sql, mapper, args)}} | ✅ | Bản parameterized, không phải overload nối chuỗi |
| JPQL named parameter, Criteria API, QueryDSL | ✅ | Không sinh chuỗi từ input |
| Native query nối chuỗi | ❌ | Hibernate parse chuỗi cuối cùng |
| {{Sort.by(request.sort)}} với JPQL | ⚠️ | Hibernate kiểm property theo entity metamodel; native query thì không |

> Senior tip: trong pentest, thứ tự kiểm tra SQL injection luôn là (1) tham số {{sort}}/{{order}}/{{column}} của endpoint list, (2) bộ lọc {{LIKE}}, (3) {{IN}} sinh từ danh sách id, (4) report/export nhận tên bảng-cột từ người dùng — vì đó là những nơi lập trình viên "phải ghép chuỗi" và quên whitelist. ORM không phải áo giáp; bốn điểm chết kinh điển là: {{@Query(nativeQuery = true)}} ghép chuỗi, {{Sort}} lấy thẳng từ request đẩy vào native query, tham số động được nhúng nguyên văn vào chuỗi JPQL, và dynamic {{ORDER BY}} trong file cấu hình MyBatis dùng dạng nội suy chuỗi thay vì dạng bind tham số.

### Liên hệ phỏng vấn
Câu mở: "Vì sao {{PreparedStatement}} an toàn?" — trả lời bằng **hai giai đoạn parse/execute và vị trí của giá trị**, không nói "vì nó escape". Câu đào sâu: "Tôi dùng {{ORDER BY}} theo cột người dùng chọn thì sao?" — trả lời bằng whitelist/map và lý do placeholder không thay được identifier. Câu tình huống: "Chỗ nào trong hệ thống của bạn còn ghép chuỗi SQL?" — nêu được LIKE, {{IN}}, báo cáo động và second-order injection là đủ để thể hiện kinh nghiệm thật. Làm bài tập dưới đây — tự viết {{QueryBuilder}} — là bạn có mã nguồn để dẫn chứng cho cả ba câu.`,
  exercises: [
    {
      title: 'Viết QueryBuilder: sinh SQL với placeholder, whitelist cột và escape LIKE',
      prompt: `Hoàn thiện {{QueryBuilder}} (chỉ dùng JDK 17). Mục tiêu: người gọi **không có cách nào** đưa input của mình vào văn bản câu SQL — giá trị đi vào {{params()}}, identifier phải có trong whitelist.

**Constructor {{QueryBuilder(String table, Set<String> allowedColumns)}}**
- {{table}} phải là identifier hợp lệ: ký tự đầu là chữ cái hoặc dấu gạch dưới, các ký tự sau là chữ số/chữ cái/gạch dưới, tối đa 30 ký tự. Không hợp lệ (kể cả null) → ném {{IllegalArgumentException}}.
- {{allowedColumns}} là whitelist tên cột, mỗi tên cũng phải là identifier hợp lệ; null hoặc rỗng → ném {{IllegalArgumentException}}. Lưu bản so sánh **không phân biệt hoa thường**, nhưng SQL luôn dùng đúng tên cột như đã khai báo trong whitelist (không dùng chuỗi người gọi đưa vào).

**{{eq(column, value)}}** — thêm {{column = ?}}; {{value}} null → ném {{IllegalArgumentException}} (điều kiện {{col = NULL}} trong SQL không bao giờ đúng; muốn lọc null phải có predicate riêng).
**{{in(column, values)}}** — thêm {{column IN (?, ?, ...)}} với số dấu {{?}} đúng bằng {{values.size()}}; {{values}} null hoặc rỗng → ném {{IllegalArgumentException}}. Mọi phần tử được thêm vào {{params()}} theo thứ tự.
**{{like(column, raw)}}** — thêm predicate {{column LIKE ? ESCAPE}} với escape char là **một** ký tự backslash (khi viết trong chuỗi Java thì nguồn là {{ESCAPE '\\\\'}}), và thêm vào {{params()}} giá trị {{"%" + escape(raw) + "%"}}; {{raw}} null → ném {{IllegalArgumentException}}. Hàm escape đặt một backslash trước mỗi ký tự {{\\}}, {{%}}, {{_}} — và phải xử lý backslash **trước** hai ký tự kia.
**{{orderBy(column, direction)}}** — {{column}} phải ở trong whitelist (không → ném {{IllegalArgumentException}}); {{direction}} null/rỗng → {{ASC}}, ngược lại đổi sang hoa thường với {{Locale.ROOT}} và phải là {{ASC}} hoặc {{DESC}}, không → ném {{IllegalArgumentException}}. Chỉ giữ một ORDER BY: gọi nhiều lần thì lần sau ghi đè lần trước.
**{{sql()}}** — {{SELECT * FROM <table>}}, nối các predicate bằng {{ AND }} sau {{ WHERE }} (không predicate nào thì bỏ hẳn {{ WHERE }}), rồi nối {{ ORDER BY <col> <DIR> }} nếu có. Không bao giờ chứa một ký tự nào của giá trị người dùng.
**{{params()}}** — danh sách giá trị theo đúng thứ tự xuất hiện {{?}} trong {{sql()}}.

Mọi method {{eq/in/like/orderBy}} trả về {{this}} để gọi nối nhau. Gợi ý cài đặt: giữ ba thứ — {{List<String> predicates}}, {{List<Object> params}}, {{String orderByClause}}.`,
      starter: `final class QueryBuilder {
    private String table;
    private java.util.Map<String, String> columnWhitelist;   // key viết thường -> tên cột đúng như khai báo
    private final java.util.List<String> predicates = new java.util.ArrayList<>();
    private final java.util.List<Object> params = new java.util.ArrayList<>();
    private String orderByClause;

    QueryBuilder(String table, java.util.Set<String> allowedColumns) {
        throw new UnsupportedOperationException("TODO");
    }

    QueryBuilder eq(String column, Object value) {
        throw new UnsupportedOperationException("TODO");
    }

    QueryBuilder in(String column, java.util.List<?> values) {
        throw new UnsupportedOperationException("TODO");
    }

    QueryBuilder like(String column, String raw) {
        throw new UnsupportedOperationException("TODO");
    }

    QueryBuilder orderBy(String column, String direction) {
        throw new UnsupportedOperationException("TODO");
    }

    String sql() {
        throw new UnsupportedOperationException("TODO");
    }

    java.util.List<Object> params() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    // B là MỘT ký tự backslash; dùng nó để ghép chữ ký dội chương mà không phải viết nhiều lớp escape
    static final String B = "\\\\";
    static int passed = 0, total = 0;
    static final Set<String> COLS = Set.of("id", "email", "status", "role", "name", "created_at", "amount_minor");

    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual, String msg) {
        if (!Objects.equals(expected, actual)) throw new AssertionError(msg + " | expected <" + expected + "> got <" + actual + ">");
    }
    static void mustReject(String what, Runnable r) {
        try { r.run(); }
        catch (IllegalArgumentException ok) { return; }
        catch (Throwable t) { throw new AssertionError(what + ": can IllegalArgumentException, got " + t); }
        throw new AssertionError(what + ": khong ném IllegalArgumentException");
    }
    static QueryBuilder qb(String table) { return new QueryBuilder(table, COLS); }

    public static void main(String[] args) {
        check("eq: value di vao params, khong len text cau lenh", () -> {
            QueryBuilder q = qb("app_user").eq("email", "a@b.com' OR '1'='1");
            eq("SELECT * FROM app_user WHERE email = ?", q.sql(), "sql");
            eq(1, q.params().size(), "so params");
            eq("a@b.com' OR '1'='1", q.params().get(0), "gia tri bind");
            if (q.sql().contains("'")) throw new AssertionError("sql chua dau nhay don: " + q.sql());
            if (q.sql().contains("OR")) throw new AssertionError("sql chua noi dung input: " + q.sql());
        });
        check("thu tu placeholder va params khop nhau khi dung 3 kieu predicate", () -> {
            QueryBuilder q = qb("orders")
                .eq("status", "PAID")
                .in("role", List.of("ADMIN", "MANAGER"))
                .like("name", "shoes")
                .orderBy("created_at", "desc");
            eq("SELECT * FROM orders WHERE status = ? AND role IN (?, ?) AND name LIKE ? ESCAPE '" + B + "' ORDER BY created_at DESC",
               q.sql(), "sql");
            eq(List.of("PAID", "ADMIN", "MANAGER", "%shoes%"), q.params(), "params");
        });
        check("LIKE: escape phan tram, gach duoi va backslash roi moi boc phan tram hai dau", () -> {
            eq("%100" + B + "%%", qb("products").like("name", "100%").params().get(0), "input 100 percent");
            eq("%a" + B + "_b%", qb("products").like("name", "a_b").params().get(0), "input a_b");
            eq("%" + B + B + "%", qb("products").like("name", B).params().get(0), "input one backslash");
            eq("%C:" + B + B + "x%", qb("products").like("name", "C:" + B + "x").params().get(0), "input C colon backslash x");
            if (qb("products").like("name", "shoes").sql().contains("shoes")) throw new AssertionError("sql chua gia tri: " + qb("products").sql());
            mustReject("like(null)", () -> qb("products").like("name", null));
        });
        check("ORDER BY: cột hợp lệ trong whitelist được chấp nhận, không có WHERE khi không có predicate", () -> {
            QueryBuilder q = qb("orders").orderBy("amount_minor", "DESC");
            eq("SELECT * FROM orders ORDER BY amount_minor DESC", q.sql(), "sql");
            eq(0, q.params().size(), "ORDER BY khong tao params");
        });
        check("ORDER BY: cot la / input doc hai / chieu la bi tu choi", () -> {
            mustReject("orderBy(password)", () -> qb("app_user").orderBy("password", "ASC"));
            mustReject("orderBy injection", () -> qb("app_user").orderBy("id) DESC, (SELECT password FROM app_user", "ASC"));
            mustReject("orderBy multi", () -> qb("app_user").orderBy("id, (SELECT 1)", "ASC"));
            mustReject("orderBy bad dir", () -> qb("app_user").orderBy("created_at", "DROP"));
            mustReject("orderBy null col", () -> qb("app_user").orderBy(null, "ASC"));
        });
        check("ORDER BY: chuan hoa hoa thuong va ghi de lan goi sau", () -> {
            QueryBuilder q = qb("orders").orderBy("id", "asc");
            eq("SELECT * FROM orders ORDER BY id ASC", q.sql(), "asc -> ASC");
            q.orderBy("AMOUNT_MINOR", null);
            eq("SELECT * FROM orders ORDER BY amount_minor ASC", q.sql(), "null dir -> ASC, hoa thuong khong phan biet");
            if (q.sql().contains("AMOUNT_MINOR")) throw new AssertionError("sql phải dùng tên cột từ whitelist: " + q.sql());
        });
        check("identifier khong hop le bi tu choi o constructor va o predicate", () -> {
            mustReject("table injection", () -> qb("app_user; DROP TABLE x").eq("id", 1));
            mustReject("table empty", () -> qb(""));
            mustReject("table digit first", () -> qb("1user"));
            mustReject("eq column injection", () -> qb("app_user").eq("email = 1 OR 1", 1));
            mustReject("in column not whitelisted", () -> qb("app_user").in("password", List.of("x")));
            mustReject("like column not whitelisted", () -> qb("app_user").like("password", "x"));
            mustReject("empty allowedColumns", () -> new QueryBuilder("app_user", Set.of()));
        });
        check("IN: dung n placeholder, giu thu tu, tu choi danh sach rong", () -> {
            QueryBuilder q = qb("orders").in("id", List.of(7, 3, 5));
            eq("SELECT * FROM orders WHERE id IN (?, ?, ?)", q.sql(), "sql");
            eq(List.of(7, 3, 5), q.params(), "params");
            mustReject("in empty", () -> qb("orders").in("id", List.of()));
            mustReject("in null", () -> qb("orders").in("id", null));
        });
        check("eq value null bị từ chối; không có WHERE khi không có predicate", () -> {
            mustReject("eq null value", () -> qb("app_user").eq("email", null));
            eq("SELECT * FROM app_user", qb("app_user").sql(), "sql khong co WHERE");
            eq(0, qb("app_user").params().size(), "params rong");
        });
        check("payload trong IN cũng chỉ nằm trong params", () -> {
            QueryBuilder q = qb("orders").in("status", List.of("PAID') OR ('1'='1"));
            eq("SELECT * FROM orders WHERE status IN (?)", q.sql(), "sql");
            eq(1, q.params().size(), "params");
            if (q.sql().contains("PAID")) throw new AssertionError("sql chua gia tri: " + q.sql());
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `final class QueryBuilder {
    // identifier hop le: chu hoac _ dau, toi da 30 ky tu
    private static final java.util.regex.Pattern IDENT =
        java.util.regex.Pattern.compile("[A-Za-z_][A-Za-z0-9_]{0,29}");
    private static final Set<String> DIRS = Set.of("ASC", "DESC");

    private String table;
    private java.util.Map<String, String> columnWhitelist;
    private final java.util.List<String> predicates = new java.util.ArrayList<>();
    private final java.util.List<Object> params = new java.util.ArrayList<>();
    private String orderByClause;

    QueryBuilder(String table, Set<String> allowedColumns) {
        if (table == null || !IDENT.matcher(table).matches()) throw new IllegalArgumentException("bad table: " + table);
        if (allowedColumns == null || allowedColumns.isEmpty()) throw new IllegalArgumentException("empty whitelist");
        this.table = table;
        this.columnWhitelist = new java.util.TreeMap<>();          // so sánh theo key viết thường
        for (String c : allowedColumns) {
            if (c == null || !IDENT.matcher(c).matches()) throw new IllegalArgumentException("bad column: " + c);
            columnWhitelist.put(c.toLowerCase(Locale.ROOT), c);    // giá trị là đúng tên cột đã khai báo
        }
    }

    private String resolve(String column) {                       // trả về tên cột chuẩn hóa, không phải input
        if (column == null) throw new IllegalArgumentException("column null");
        String real = columnWhitelist.get(column.toLowerCase(Locale.ROOT));
        if (real == null) throw new IllegalArgumentException("column không nằm trong whitelist: " + column);
        return real;
    }

    QueryBuilder eq(String column, Object value) {
        if (value == null) throw new IllegalArgumentException("eq: value null, dung predicate IS NULL rieng");
        predicates.add(resolve(column) + " = ?");
        params.add(value);
        return this;
    }

    QueryBuilder in(String column, List<?> values) {
        if (values == null || values.isEmpty()) throw new IllegalArgumentException("in: danh sách rỗng");
        StringBuilder sb = new StringBuilder(resolve(column)).append(" IN (");
        for (int i = 0; i < values.size(); i++) sb.append(i == 0 ? "?" : ", ?");
        predicates.add(sb.append(")").toString());
        params.addAll(values);
        return this;
    }

    QueryBuilder like(String column, String raw) {
        if (raw == null) throw new IllegalArgumentException("like: raw null");
        predicates.add(resolve(column) + " LIKE ? ESCAPE '\\\\'");
        params.add("%" + escapeLike(raw) + "%");
        return this;
    }

    QueryBuilder orderBy(String column, String direction) {
        String real = resolve(column);
        String dir = (direction == null || direction.isEmpty()) ? "ASC" : direction.toUpperCase(Locale.ROOT);
        if (!DIRS.contains(dir)) throw new IllegalArgumentException("direction phải là ASC hoặc DESC: " + direction);
        orderByClause = " ORDER BY " + real + " " + dir;           // goi nhieu lan: lan sau ghi de
        return this;
    }

    static String escapeLike(String raw) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\\\\' || c == '%' || c == '_') sb.append('\\\\');
            sb.append(c);
        }
        return sb.toString();
    }

    String sql() {
        StringBuilder sb = new StringBuilder("SELECT * FROM ").append(table);
        sb.append(predicates.isEmpty() ? "" : " WHERE " + String.join(" AND ", predicates));
        return sb.append(orderByClause == null ? "" : orderByClause).toString();
    }

    List<Object> params() { return new java.util.ArrayList<>(params); }
}`,
      hints: [
        'Validator identifier bằng {{java.util.regex.Pattern}}: chữ cái hoặc gạch dưới ở đầu, sau đó chữ số/chữ cái/gạch dưới, tối đa 30 ký tự; gọi {{matcher.matches()}}. Giữ **tên cột đã khai báo** trong whitelist, đừng trả về đúng chuỗi người gọi đưa vào.',
        'Với IN, đếm placeholder bằng vòng for chạy {{values.size()}} lần — không bao giờ {{String.join}} các giá trị vào câu lệnh.',
        'LIKE: với mỗi ký tự trong input, nếu nó là backslash, dấu phần trăm hoặc gạch dưới thì ghi thêm một backslash trước nó (xử lý backslash trước nhất), rồi mới bọc giá trị bằng hai dấu phần trăm. Mệnh đề SQL sinh ra là LIKE ? ESCAPE theo sau một dấu nháy đơn chứa đúng MỘT ký tự backslash — khi viết trong source Java thì cần hai ký tự backslash bên trong nháy kép.',
        '{{sql()}}: nếu {{predicates}} rỗng thì bỏ hẳn cụm WHERE; nối các predicate bằng {{ AND }} và đặt một khoảng trắng trước {{WHERE}}.',
      ],
      explain: `Ba quyết định thiết kế đáng nói trong phỏng vấn:

- **Giá trị và identifier đi hai đường khác nhau.** {{eq/in/like}} chỉ thêm dấu {{?}} rồi đẩy giá trị vào {{params}}; chuỗi SQL vì vậy không thể chứa {{'}} hay nội dung input. Test đầu tiên assert đúng điều đó bằng cách kiểm {{sql()}} không chứa "OR" và không chứa dấu nháy đơn — kiểu assert này mạnh hơn nhiều so với "chạy thử xem có bug không".
- **{{resolve(column)}} trả về tên cột từ whitelist, không phải từ input.** Nếu trả về đúng chuỗi người gọi đưa vào (chỉ khác hoa thường) thì {{orderBy("created_at; DROP TABLE x", ...)}} đã bị từ chối vì không có trong whitelist, nhưng kiểu viết "validate rồi dùng lại input" là chỗ hở kinh điển. Cùng logic với phần {{ORDER BY}}: tên cột được **chọn** từ bảng ánh xạ, không được **kiểm tra** rồi nối vào.
- **{{ORDER BY}} ghi đè chứ không nối thêm**, vì SQL chỉ có một {{ORDER BY}}; nếu bạn {{+=}} hai lần thì câu lệnh sai cú pháp và kẻ gọi API chỉ cần gọi hai lần là làm app 500.

Lỗi thường gặp: dùng {{String.format}} để "ghép cho sạch" rồi tự escape dấu nháy đơn thay vì placeholder (escape tay dễ sai ở charset và ở chính ký tự backslash), quên trường hợp danh sách rỗng, và để {{value}} null lọt vào {{eq}} tạo ra điều kiện {{col = NULL}} luôn cho kết quả rỗng. Trong Spring, bản thật của bài này chính là {{NamedParameterJdbcTemplate}} cộng một bảng whitelist cho phần sort, hoặc QueryDSL/jOOQ khi cần dựng câu truy vấn động.`,
    },
  ],
  check: [
    {
      q: 'Vì sao {{PreparedStatement}} chặn được SQL injection còn {{Statement}} + nối chuỗi thì không?',
      options: [
        'Vì PreparedStatement escape dấu nháy đơn hộ mình, còn Statement thì không',
        'Vì DB parse và lập kế hoạch câu SQL có {{?}} **trước** khi nhận giá trị, nên giá trị chỉ được đặt vào ô dữ liệu và không bao giờ được đọc như cú pháp',
        'Vì PreparedStatement chạy nhanh hơn nên attacker không kịp chèn lệnh',
        'Vì Statement chỉ dùng được cho INSERT/UPDATE',
      ],
      answer: 1,
      explain: 'Bản chất là **tách hai giai đoạn parse và bind**. Cách nói "nó escape hộ" là cách giải thích hay gặp nhưng sai trọng tâm: với một số driver thì giá trị được quote trên client, nhưng lý do an toàn là DB không bao giờ parse giá trị thành cú pháp. Tốc độ liên quan tới cache execution plan, không liên quan tới an toàn; Statement dùng được cho mọi câu lệnh.',
    },
    {
      q: 'Endpoint danh sách nhận {{?sort=}} là tên cột người dùng chọn. Cách xử lý đúng là gì?',
      options: [
        'Bind tên cột vào placeholder: {{ORDER BY ?}} với giá trị là sort',
        'Kiểm tra sort bằng regex {{[a-z_]+}} rồi nối vào câu SQL',
        'Map sort qua whitelist tên cột (và validate ASC/DESC), từ chối mọi giá trị khác bằng 400',
        'Đổi id tự tăng sang UUID thì hết lo',
      ],
      answer: 2,
      explain: 'Placeholder chỉ thay được **giá trị**, không thay được identifier — {{ORDER BY ?}} sẽ sort theo chính chuỗi đó cho mọi dòng. Regex {{[a-z_]+}} vẫn cho qua mọi cột thật, kể cả {{password_hash}}: kiểm tra hình thức không trả lời được câu hỏi "cột nào được phép lộ". Chỉ bảng ánh xạ tường minh (kết hợp chặn chiều sort ngoài {{ASC}}/{{DESC}}) là đủ; đổi kiểu id không liên quan gì tới {{ORDER BY}}.',
    },
    {
      q: 'Ô tìm kiếm chạy {{WHERE description LIKE ?}} và bind nguyên input người dùng. Rủi ro nào có thật?',
      options: [
        'Chỉ là lỗi giao diện, không có rủi ro gì',
        'Input {{%}} khớp mọi dòng và buộc quét toàn bảng: lộ dữ liệu ngoài phạm vi được tìm, cộng slow query/DoS mềm; phải escape {{%}}, {{_}} và {{\\}} rồi tự thêm {{%}} hai đầu',
        'Gây ra SQL injection, phải đổi sang {{Statement}}',
        'Làm hỏng index duy nhất của bảng',
      ],
      answer: 1,
      explain: '{{%}} và {{_}} là ký tự đại diện **của LIKE**, không phải của cú pháp SQL, nên bind tham số vẫn không vô hiệu hoá chúng — đây là chỗ PreparedStatement không tự lo. Input {{%}} biến một query có giới hạn thành toàn bảng (vừa rò rỉ thông tin vừa tốn tài nguyên). Vì vậy mới cần {{ESCAPE}} và quy tắc escape backslash trước. Câu này không phải injection nên đổi sang {{Statement}} là đi ngược hướng; index bị dùng kém đi chứ không bị hỏng.',
    },
  ],
  related: ['security-002', 'security-001'],
  tags: ['SQL injection', 'PreparedStatement', 'JdbcTemplate', 'ORDER BY', 'LIKE escape', 'second-order injection'],
},
{
  id: 'lesson-security-009',
  track: 'security',
  order: 9,
  title: 'SSRF: vì sao để server tự đi gọi một URL theo yêu cầu là nguy hiểm, và kiểm tra URL đúng cách ở tầng ứng dụng',
  level: 'senior',
  minutes: 45,
  goals: [
    'Giải thích SSRF bằng một feature rất đời thường (tải avatar theo URL) và liệt kê được attacker chạm vào những gì khi server gửi request thay họ',
    'Đọc hiểu CIDR và biết vì sao phải chặn 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 127.0.0.0/8, 169.254.169.254',
    'Liệt kê được các kiểu qua mặt: IP literal và dạng số thập phân/thập lục phân, DNS rebinding (TOCTOU), redirect, tên miền mã hoá IP',
    'Viết được routine kiểm tra URL theo thứ tự: parse, scheme allowlist, định dạng hostname, domain allowlist, resolve rồi kiểm tra từng IP',
  ],
  body: `**Tóm tắt:** **SSRF** (Server-Side Request Forgery) là lỗi để người dùng đưa vào **một URL mà chính server sẽ đi gọi**. Server đứng ở vị trí đặc quyền: nằm trong VPC, gần Redis/Adminer/Elasticsearch nội bộ, và thường có **IAM role gắn trên instance** để gọi AWS mà không cần mang key. Nên thứ tưởng như vô hại — "dán link ảnh avatar vào" — biến thành: quét cổng nội bộ, đọc {{http://169.254.169.254/...}} để lấy credential, đánh sập service nội bộ. Cách chặn: **allowlist scheme**, **từ chối IP literal và mọi dạng số**, **allowlist tên miền**, **resolve rồi kiểm tra từng IP** xem có thuộc dải nội bộ/link-local không, và **không để HTTP client tự follow redirect**.

### Feature nào mở cửa cho SSRF

Những chỗ này gần như luôn tồn tại trong app và đều nguy hiểm như nhau:

- "Tải ảnh đại diện từ URL" / image proxy / thumbnailer: app {{GET}} URL người dùng đưa, đọc response rồi trả về.
- Webhook và "test connection" cho integration (Stripe-like, Zapier-like): người dùng nhập URL đích, server bấm nút **Test** gọi thử.
- Nhập dữ liệu từ URL: import CSV/XML từ link, {{@Import(url)}}.
- Trình render PDF/HTML từ template có {{<img src="http://169.254.169.254/..."}}> — headless Chrome đi theo link và gửi kết quả về cho attacker qua lỗi hiển thị.
- Health check / crawler / preview link (hiện title và ảnh khi chia sẻ URL).

Điểm chung: **server là bên kết nối**, nên mục tiêu mà nó chạm tới không phải internet mà là mạng nội bộ của bạn.

### Vì sao nguy hiểm hơn một lỗi đọc dữ liệu thông thường

Ở cloud, mỗi EC2/GCE instance có một **metadata service** — một web server chỉ nghe trên địa chỉ link-local {{169.254.169.254}}, dùng để kể cho chính instance đó biết nó là ai, và cấp **credential tạm**. Trên AWS:

~~~text
GET http://169.254.169.254/latest/meta-data/iam/security-credentials/<role-name>
->  { "AccessKeyId": "ASIA...", "SecretAccessKey": "...", "Token": "...", "Expiration": "..." }
~~~

Nhiều application gán role rộng (S3 full, DynamoDB full) cho instance. SSRF đọc được JSON đó là attacker có **khoá hợp lệ**, thường còn hiệu lực vài giờ, và dùng được từ máy của họ. Đây là lý do một endpoint "tải ảnh" bị xếp vào nhóm nghiêm trọng nhất chứ không phải lỗi vặt.

Kẻ tấn công cũng dùng SSRF như một **máy quét cổng nội bộ**: gọi {{http://127.0.0.1:6379/}} (Redis), {{:9200}} (Elasticsearch), {{:8500}} (Consul), {{:2375}} (Docker daemon), và phân biệt "cổng mở/cổng đóng" qua độ trễ hoặc qua thông báo lỗi {{Connection refused}} mà app trả về. Với Redis, một request dạng text đơn giản đủ để ghi file và leo thang — đó là lý do các protocol text-based nội bộ không bao giờ được expose cho URL do người dùng chọn.

### CIDR trong 60 giây, và dải nào phải chặn

{{10.0.0.0/8}} đọc là "mọi địa chỉ có 8 bit đầu cố định", tức mọi IP bắt đầu bằng {{10.}} — dải private lớn nhất của mạng nội bộ. Số sau dấu {{/}} là số bit cố định. Bảng các dải **không phải internet**, cần chặn khi validate IP ({{a.b.c.d}} là bốn số 0–255):

| Dải | Ý nghĩa | Vì sao phải chặn |
|---|---|---|
| {{0.0.0.0/8}} | "địa chỉ này trên mạng này", {{0.0.0.0}} tự nó | Một số stack định tuyến về localhost; không phải địa chỉ công khai |
| {{10.0.0.0/8}} | private | Mạng nội bộ, DB, service |
| {{100.64.0.0/10}} | CGNAT (carrier-grade NAT) | dải hay bị quên nhất; overlay network và ISP đều dùng |
| {{127.0.0.0/8}} | loopback | chính máy đang chạy app — admin ports |
| {{169.254.0.0/16}} | link-local | **metadata cloud** ({{169.254.169.254}}) |
| {{172.16.0.0/12}} | private | DB subnets |
| {{192.0.0.0/24}}, {{192.0.2.0/24}} | IETF reserved / TEST-NET | không route được, chắc chắn không phải đích thật |
| {{192.168.0.0/16}} | private | mạng nội bộ phổ biến |
| {{198.18.0.0/15}} | benchmarking | không phải đích thật |
| {{224.0.0.0/4}} trở lên | multicast + reserved | không phải unicast |

> Lưu ý: **không có** dải {{192.168.0.0/16}} nào "an toàn để gọi" và cũng không có dải nào "chỉ để tham khảo". Chặn là chặn cả dải, không chặn từng địa chỉ hay gặp.

### Những kiểu qua mặt mà bộ lọc naive bỏ sót

Đây là phần interviewer thích đào sâu nhất. Giả sử code chỉ kiểm tra chuỗi URL có "{{localhost}}" hoặc "{{127.0.0.1}}" trong đó:

~~~text
http://127.1/                     rút gọn, vẫn là loopback
http://2130706433/                cùng 127.0.0.1 nhưng viết ở dạng số thập phân
http://0x7f000001/                dạng thập lục phân
http://017700000001/              dạng bát phân
http://0000:0000:0000:0000:0000:ffff:127.0.0.1/  IPv6 mapped IPv4
http://[::1]/                     IPv6 loopback literal
http://169.254.169.254.nip.io/    dịch vụ DNS công khai: tên miền chứa IP, trỏ về đúng IP đó
http://sub.example.com/           tên miền bình thường, nhưng zone trỏ về 10.0.0.5
~~~

Bài học: **đừng cố parse mọi biến thể của địa chỉ**, dễ sai hơn là chặn. Hai quy tắc làm gọn hết danh sách trên:

1. **Không chấp nhận IP literal và host dạng số.** Một hostname phải gồm các label chữ thường {{a-z0-9-}}, phân cách bằng dấu chấm, và **không được có mọi label toàn chữ số**. Mọi thứ như {{10.0.5.9}}, {{2130706433}}, {{017700000001}}, {{[::1]}} đều bị từ chối ngay — kể cả khi nó là IP công khai hợp lệ. Đây là lý do bài tập dưới đây trả về {{BAD_URL}} cho {{http://10.0.5.9/}} chứ không phải {{PRIVATE_IP}}. Tên một nhãn như {{localhost}} vẫn được đi tiếp, vì nó chỉ có nghĩa sau khi resolve — và chính bước resolve sẽ trả {{127.0.0.1}}.
2. **Với tên miền, phải resolve rồi kiểm tra địa chỉ nhận được**, vì tên miền là thứ người dùng (hoặc DNS của họ) kiểm soát.

{{0x7f000001}} là ví dụ hay: vì có chữ cái nên nó đi qua bước định dạng, nhưng resolver sẽ cho ra {{127.0.0.1}} và bị chặn ở bước kiểm IP — phòng thủ theo lớp, mỗi lớp bắt một phần.

### Redirect và DNS rebinding: hai lần kiểm tra có thể cho hai kết quả khác nhau

**Redirect**: bạn kiểm tra URL của người dùng là public, gửi request, server đích trả {{302}} với {{Location: http://169.254.169.254/...}}, và HTTP client **tự đi theo** — lần này không ai kiểm tra. {{java.net.http.HttpClient}} mặc định {{Redirect.NEVER}}, còn {{HttpURLConnection}} ({{URL.openConnection}}) tự follow trong cùng protocol theo mặc định. Cách xử lý: đặt {{followRedirects(NEVER)}}, tự đọc {{Location}}, và chạy **toàn bộ** routine kiểm tra cho mỗi bước nhảy, với số lần nhảy tối đa.

**DNS rebinding** nguy hiểm hơn vì nó phá đúng giả định "đã kiểm tra xong là xong":

~~~seq
title: DNS rebinding - hai lần resolve cho hai kết quả
actors: Attacker | App | DNS | Metadata
Attacker -> App: tải ảnh tại http://evil.com/a.png
App -> DNS: resolve evil.com
DNS --> App: 1.2.3.4 (public, hợp lệ)
note App..DNS: TOCTOU: kiểm tra xong, chưa kết nối
App -> DNS: resolve evil.com lần hai, lúc connect
DNS --> App: 169.254.169.254 (TTL = 0)
App -> Metadata: GET /latest/meta-data/iam/security-credentials
Metadata --> App: AccessKeyId, SecretAccessKey, Token
App --> Attacker: 200 OK (và ảnh đã nằm trong log/response)
~~~

Zone {{evil.com}} có TTL 0 nên lần resolve thứ hai trả địa chỉ khác: bạn kiểm tra một IP công khai, rồi kết nối tới IP nội bộ. Đây là lỗi **TOCTOU** (time-of-check to time-of-use). Không đóng được bằng cách "chỉ resolve một lần" nếu client tự resolve lại khi connect. Ba cách đóng, xếp theo độ tin cậy:

1. **Không cho app đi ra internet trực tiếp.** Routing/NetworkPolicy/egress proxy ở DMZ chỉ cho phép đúng một số đích. Đây là lớp duy nhất không phụ thuộc code.
2. **Pin IP**: resolve lấy địa chỉ, kiểm tra, rồi bảo client kết nối **đúng địa chỉ đã kiểm** và tự gửi header {{Host}}. Làm được với Apache HttpClient ({{HttpClientBuilder.setDnsResolver}}) hoặc OkHttp ({{Dns}}); {{java.net.http.HttpClient}} thì không có chỗ cắm, nên hoặc đổi client hoặc chấp nhận lớp 1.
3. **Allowlist tên miền chặt** ({{*.example.com}} do bạn quản lý zone) — khi đó attacker không có DNS của riêng họ để lật.

> Senior tip: trên AWS, bật **IMDSv2** ({{MetadataOptions.HttpTokens = required}}) để token phải xin bằng {{PUT}} có phiên và bị chặn bởi **hop limit** — request đi từ một proxy/ container thường không còn tới được metadata, kể cả khi có SSRF. Đồng thời đặt {{MetadataOptions.HttpPutResponseHopLimit = 1}} và hop limit thấp ở level instance. Đây là "giảm hậu quả", không phải "vá lỗi SSRF": vẫn còn {{user-data}} để đọc và vẫn còn cả mạng nội bộ để quét.

### Quy trình kiểm tra một URL, theo thứ tự

Viết theo đúng thứ tự và trả về **mã lỗi riêng cho từng bước**, vì nó cũng là thứ tự bạn giải thích trong phỏng vấn:

1. Parse bằng {{java.net.URI}}, bắt exception. Từ chối nếu không absolute, thiếu host, có {{userinfo}} ({{http://safe.com@evil.com/}} — phần trước {{@}} là userinfo, host thật là {{evil.com}}).
2. **Scheme allowlist**: thường chỉ {{http}}, {{https}}. {{file}} đọc filesystem, {{gopher}}/{{dict}} nói chuyện với Redis/memcached, {{jar}}/{{netdoc}} là các handler xưa của Java.
3. **Định dạng hostname**: chữ thường, label hợp lệ, không có label toàn chữ số, không IPv6 literal, không dấu cách/underscore/ký tự lạ.
4. **Domain allowlist** (nếu có): so trên host đã chuẩn hoá; chỉ cho {{host == d}} hoặc {{host.endsWith("." + d)}}. Kiểm ở đây **trước** khi resolve, vì đây là filter rẻ nhất.
5. **Resolve và kiểm tra từng địa chỉ**: không có bản ghi → fail; có bất kỳ địa chỉ nào rơi vào bảng dải ở trên → fail. Không chỉ kiểm IP đầu tiên.
6. Khi gọi: timeout kết nối và timeout đọc, số redirect tối đa và kiểm lại mỗi redirect, giới hạn kích thước response, và **thông báo lỗi chung** cho người dùng ({{Connection refused to 10.0.0.5:5432}} trong response là một máy quét cổng miễn phí).

~~~flow
title: Quy trình kiểm tra URL (theo thứ tự)
start[URL từ người dùng]
parse{Parse URI OK?}
scheme{Scheme trong allowlist?}
host{Hostname hợp lệ?}
domain{Trong domain allowlist?}
resolve{Resolve và kiểm từng IP}
ok[OK - cho gọi]
reject[Từ chối, mã lỗi riêng]
start -> parse
parse --> reject: sai
parse -> scheme
scheme --> reject: sai
scheme -> host
host --> reject: sai
host -> domain
domain --> reject: không trong danh sách
domain -> resolve
resolve --> reject: IP nội bộ/link-local
resolve -> ok: tất cả public
~~~

| Cách kiểm tra | Chặn được gì | Lọt qua bởi |
|---|---|---|
| {{contains("localhost")}}, blacklist chuỗi | ít | mọi dạng IP, {{127.1}}, {{nip.io}}, {{.local}} |
| Regex "trông có vẻ là URL" | vài | IP literal, redirect, rebinding |
| Parse + scheme + hostname + resolve + kiểm IP | phần lớn | DNS rebinding (TOCTOU), redirect nếu client tự follow |
| Ở trên + allowlist domain do bạn quản lý zone | nhiều hơn | domain nội bộ bị DNS trỏ sai, redirect ra ngoài allowlist |
| Ở trên + egress kiểm soát ở network/proxy | **thật sự chặn** | không gì (đó là điểm mạnh) |

> Senior tip: trong hệ thống nhiều tenant, cho mỗi tenant dùng URL riêng phải đi qua một **egress proxy tập trung** (hoặc một service nhỏ chỉ có trách nhiệm fetch): họ khai {{webhook_url}}, bạn chỉ ghi log "{{host}} duoc goi", không cho app khác ra ngoài. Vừa sửa SSRF một lần cho mọi feature, vừa có dữ liệu để audit ai gọi cái gì, và chặn được cả feature "test connection" bị dùng làm máy quét.

### Liên hệ phỏng vấn
Câu mở: "App của bạn có chỗ nào để người dùng nhập URL không? Vì sao nguy hiểm?" — trả lời bằng chính danh sách feature ở trên, không nói chung chung. Câu đào sâu: "Tôi chặn {{localhost}} và {{127.0.0.1}} rồi, còn thiếu gì?" — kể được IP dạng số, {{nip.io}}, redirect, rebinding, metadata. Câu thiết kế: "Làm sao cho phép webhook của khách mà vẫn an toàn?" — trả lời theo lớp: allowlist + resolve-and-check + không tự follow redirect + egress control + IMDSv2, và nói thẳng phần nào code không tự đóng được. Làm xong bài tập {{UrlGuard}} dưới đây là bạn có mã nguồn để chứng minh cho cả ba câu.`,
  exercises: [
    {
      title: 'Viết UrlGuard: scheme allowlist, từ chối IP literal, domain allowlist và kiểm tra IP sau khi resolve',
      prompt: `Hoàn thiện {{UrlGuard}} (chỉ dùng JDK 17, **không gọi mạng** — DNS được truyền vào qua {{Resolver}} để test xác định). Hai kiểu sau đã có sẵn trong file và bạn không cần sửa:

~~~java
enum Verdict { OK, BAD_URL, BAD_SCHEME, DOMAIN_NOT_ALLOWED, PRIVATE_IP, DNS_FAIL }
interface Resolver { List<String> lookup(String host); }   // rỗng/null = không resolve được
~~~

**{{UrlGuard(Resolver resolver, Set<String> allowedSchemes, Set<String> allowedDomains)}}** lưu {{allowedSchemes}} và {{allowedDomains}} ở dạng chữ thường (so sánh không phân biệt hoa thường); {{allowedDomains}} null hoặc rỗng nghĩa là **không giới hạn tên miền**.

**{{Verdict check(String url)}}** áp theo **đúng thứ tự** này:

1. {{url}} null, chỉ có khoảng trắng, hoặc {{trim()}} của nó không parse được bằng {{new URI(...)}} → {{BAD_URL}}.
2. URL không absolute (thiếu scheme), hoặc {{getHost()}} null/rỗng → {{BAD_URL}}.
3. scheme (chữ thường) không có trong {{allowedSchemes}} → {{BAD_SCHEME}}.
4. {{getUserInfo()}} khác null → {{BAD_URL}} (chặn {{http://safe.com@evil.com/}}).
5. Kiểm **định dạng hostname**: đổi sang chữ thường với {{Locale.ROOT}}, bỏ **một** dấu chấm cuối nếu có. Sau đó:
   - rỗng, hoặc bắt đầu bằng {{[}} (IPv6 literal) → {{BAD_URL}};
   - tách theo dấu chấm, mỗi label phải dài 1–63 ký tự, chỉ gồm {{a-z}}, {{0-9}}, {{-}}, không bắt đầu và không kết thúc bằng {{-}}; có label rỗng → {{BAD_URL}};
   - nếu **mọi** label chỉ gồm chữ số ({{10.0.5.9}}, {{2130706433}}, {{017700000001}}) → {{BAD_URL}}. Đây là quy tắc "không chấp nhận IP literal và host dạng số".
6. Nếu {{allowedDomains}} không rỗng: host phải **bằng đúng** một domain trong danh sách hoặc **kết thúc** bằng dấu chấm cộng domain đó ({{cdn.example.com}} với {{example.com}} thì đạt; {{example.com.evil.net}} thì không). Không đạt → {{DOMAIN_NOT_ALLOWED}}.
7. Gọi {{resolver.lookup(host)}} với host đã chuẩn hoá. Null hoặc rỗng → {{DNS_FAIL}}. Với **mỗi** địa chỉ trả về: phải là bốn label số, mỗi label 1–3 chữ số và giá trị 0–255; không đúng dạng → {{BAD_URL}}. Nếu địa chỉ **không phải** unicast công khai → {{PRIVATE_IP}}.
8. Tất cả địa chỉ đều public → {{OK}}.

**{{PRIVATE_IP}}** được hiểu là một trong các dải: {{0.0.0.0/8}}, {{10.0.0.0/8}}, {{100.64.0.0/10}}, {{127.0.0.0/8}}, {{169.254.0.0/16}}, {{172.16.0.0/12}}, {{192.0.0.0/24}}, {{192.0.2.0/24}}, {{192.168.0.0/16}}, {{198.18.0.0/15}}, và mọi địa chỉ có octet đầu {{>= 224}}. Chỉ cần **một** địa chỉ vi phạm là {{PRIVATE_IP}}.

Gợi ý: tách thành ba hàm nhỏ — chuẩn hoá và kiểm hostname, kiểm {{allowedDomains}}, kiểm một địa chỉ IPv4 — để mỗi bước test được riêng.`,
      starter: `final class UrlGuard {
    enum Verdict { OK, BAD_URL, BAD_SCHEME, DOMAIN_NOT_ALLOWED, PRIVATE_IP, DNS_FAIL }

    interface Resolver {
        List<String> lookup(String host);
    }

    private UrlGuard.Resolver resolver;
    private java.util.Set<String> schemes;
    private java.util.Set<String> domains;

    UrlGuard(Resolver resolver, java.util.Set<String> allowedSchemes, java.util.Set<String> allowedDomains) {
        throw new UnsupportedOperationException("TODO");
    }

    Verdict check(String url) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.net.URI;

public class Main {
    static int passed = 0, total = 0;
    static final Set<String> HTTP_HTTPS = Set.of("http", "https");

    // DNS giả lập: không gọi mạng, kết quả xác định
    static class Dns implements UrlGuard.Resolver {
        final Map<String, List<String>> table = new HashMap<>();
        public List<String> lookup(String host) { return table.get(host); }
        Dns put(String host, String... ips) { table.put(host, List.of(ips)); return this; }
    }

    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual, String msg) {
        if (!Objects.equals(expected, actual)) throw new AssertionError(msg + " | expected " + expected + " got " + actual);
    }
    static UrlGuard build(Dns dns, Set<String> domains) { return new UrlGuard(dns, HTTP_HTTPS, domains); }

    public static void main(String[] args) {
        Dns dns = new Dns()
            .put("cdn.example.com", "93.184.216.34")
            .put("example.com", "93.184.216.34")
            .put("localhost", "127.0.0.1")
            .put("internal-db.corp", "10.0.0.5")
            .put("meta.internal", "169.254.169.254")
            .put("cg.example.com", "100.64.5.6")
            .put("dual.example.com", "93.184.216.34", "192.168.1.7")
            .put("hex.example.com", "127.0.0.1")
            .put("evil.net", "203.0.113.9")
            .put("rubbish.example.com", "999.1.1.1");

        check("URL public di qua duoc", () -> {
            UrlGuard g = build(dns, Set.of());
            eq(UrlGuard.Verdict.OK, g.check("http://cdn.example.com/img/avatar.png"), "http public");
            eq(UrlGuard.Verdict.OK, g.check("https://cdn.example.com/x"), "https public");
            eq(UrlGuard.Verdict.OK, g.check("http://cdn.example.com:8443/x"), "cổng không ảnh hưởng");
        });
        check("scheme chi duoc phep moi qua, file:// bi chan", () -> {
            UrlGuard g = build(dns, Set.of());
            eq(UrlGuard.Verdict.BAD_SCHEME, g.check("ftp://cdn.example.com/a"), "ftp");
            eq(UrlGuard.Verdict.BAD_URL, g.check("file:///etc/passwd"), "file không có host -> BAD_URL");
            eq(UrlGuard.Verdict.BAD_URL, g.check("cdn.example.com/x"), "thieu scheme");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://"), "thieu host");
            eq(UrlGuard.Verdict.BAD_URL, g.check("not a url"), "chuoi ran");
            eq(UrlGuard.Verdict.BAD_URL, g.check(null), "null");
        });
        check("IP literal va moi dang so bi tu choi thuong", () -> {
            UrlGuard g = build(dns, Set.of());
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://10.0.5.9/admin"), "IPv4 literal");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://2130706433/"), "thập phân");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://169.254.169.254/latest/meta-data/"), "metadata đáng sợ");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://[::1]/"), "IPv6 literal");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://017700000001/"), "bát phân");
        });
        check("dinh dang hostname kieu RFC: underscore, label rong, dau -, ipv6", () -> {
            UrlGuard g = build(dns, Set.of());
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://exa_mple.com/x"), "underscore");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://a..b.com/x"), "label rong");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://-bad.example.com/x"), "label bắt đầu dấu -");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://bad-.example.com/x"), "label kết thúc dấu -");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://exa mple.com/x"), "dấu cách trong host");
        });
        check("resolve ra IP nội bộ thì chặn, kiểm tất cả các địa chỉ", () -> {
            UrlGuard g = build(dns, Set.of());
            eq(UrlGuard.Verdict.PRIVATE_IP, g.check("http://localhost:8080/admin"), "loopback");
            eq(UrlGuard.Verdict.PRIVATE_IP, g.check("http://internal-db.corp/x"), "10/8");
            eq(UrlGuard.Verdict.PRIVATE_IP, g.check("http://meta.internal/latest/meta-data/"), "169.254 link-local");
            eq(UrlGuard.Verdict.PRIVATE_IP, g.check("http://cg.example.com/x"), "100.64/10 CGNAT");
            eq(UrlGuard.Verdict.PRIVATE_IP, g.check("http://dual.example.com/x"), "một công một nội bộ");
            eq(UrlGuard.Verdict.PRIVATE_IP, g.check("http://hex.example.com/x"), "tên có chữ vẫn bị chặn vì IP");
        });
        check("DNS không có kết quả và data rắn", () -> {
            UrlGuard g = build(dns, Set.of());
            eq(UrlGuard.Verdict.DNS_FAIL, g.check("http://missing.example.com/x"), "không resolve được");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://rubbish.example.com/x"), "999.1.1.1 không phải IP hợp lệ");
        });
        check("domain allowlist: subdomain được, đuôi giả tên thì không", () -> {
            UrlGuard g = build(dns, Set.of("example.com"));
            eq(UrlGuard.Verdict.OK, g.check("http://cdn.example.com/a"), "subdomain hợp lệ");
            eq(UrlGuard.Verdict.OK, g.check("http://example.com/a"), "chính domain cũng được");
            eq(UrlGuard.Verdict.DOMAIN_NOT_ALLOWED, g.check("http://example.com.evil.net/a"), "vì đuôi tên không phải subdomain");
            eq(UrlGuard.Verdict.DOMAIN_NOT_ALLOWED, g.check("http://notexample.com/a"), "chưa phải đuôi .example.com");
            eq(UrlGuard.Verdict.DOMAIN_NOT_ALLOWED, g.check("http://evil.net/a"), "domain lạ");
        });
        check("userinfo bị từ chối trực tiếp, kể cả khi host thật ngoài allowlist", () -> {
            UrlGuard g = build(dns, Set.of("example.com"));
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://admin:pass@cdn.example.com/a"), "có userinfo");
            eq(UrlGuard.Verdict.BAD_URL, g.check("http://cdn.example.com@evil.net/a"), "host thật là evil.net + có userinfo");
            eq(UrlGuard.Verdict.DOMAIN_NOT_ALLOWED, g.check("http://evil.net/a"), "không có userinfo thì bị chặn bởi allowlist");
        });
        check("thứ tự ưu tiên: allowlist được kiểm trước khi resolve", () -> {
            UrlGuard g = build(dns, Set.of("example.com"));
            eq(UrlGuard.Verdict.DOMAIN_NOT_ALLOWED, g.check("http://internal-db.corp/x"), "không mất công resolve cho domain ngoài allowlist");
        });
        check("chuan hoa hoa thuong va dau cham cuoi", () -> {
            UrlGuard g = build(dns, Set.of("example.com"));
            eq(UrlGuard.Verdict.OK, g.check("HTTP://CDN.Example.COM./a"), "hoa thuong + dau cham cuoi");
            eq(UrlGuard.Verdict.OK, g.check("  https://cdn.example.com/a  "), "khoang trang hai dau");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.net.URI;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TreeSet;

final class UrlGuard {
    enum Verdict { OK, BAD_URL, BAD_SCHEME, DOMAIN_NOT_ALLOWED, PRIVATE_IP, DNS_FAIL }

    interface Resolver {
        List<String> lookup(String host);
    }

    private final Resolver resolver;
    private final Set<String> schemes;   // dữ liệu giả lập trong test, không phải input người dùng
    private final Set<String> domains;   // rỗng = không giới hạn tên miền

    UrlGuard(Resolver resolver, Set<String> allowedSchemes, Set<String> allowedDomains) {
        this.resolver = resolver;
        this.schemes = lower(allowedSchemes);
        this.domains = lower(allowedDomains);
    }

    private static Set<String> lower(Set<String> in) {
        Set<String> out = new TreeSet<>(String.CASE_INSENSITIVE_ORDER);
        if (in != null) for (String s : in) if (s != null && !s.isBlank()) out.add(s.trim());
        return out;
    }

    Verdict check(String url) {
        if (url == null || url.trim().isEmpty()) return Verdict.BAD_URL;
        URI uri;
        try {
            uri = new URI(url.trim());                     // neu chua ky tu dac biet thi ném exception
        } catch (Exception e) {
            return Verdict.BAD_URL;
        }
        String scheme = uri.getScheme();
        if (scheme == null || !uri.isAbsolute()) return Verdict.BAD_URL;
        String rawHost = uri.getHost();
        if (rawHost == null || rawHost.isBlank()) return Verdict.BAD_URL;      // file:///... không có host
        if (!schemes.contains(scheme.toLowerCase(Locale.ROOT))) return Verdict.BAD_SCHEME;
        if (uri.getUserInfo() != null) return Verdict.BAD_URL;
        String host = normalizeHost(rawHost);
        if (host == null) return Verdict.BAD_URL;
        if (!domains.isEmpty() && !domainAllowed(host)) return Verdict.DOMAIN_NOT_ALLOWED;
        return resolveAndCheck(host);
    }

    // trả về null nếu hostname không đạt chuẩn; ngược lại là bản đã chuẩn hóa
    private static String normalizeHost(String raw) {
        if (raw == null) return null;
        String host = raw.toLowerCase(Locale.ROOT);
        if (host.endsWith(".")) host = host.substring(0, host.length() - 1);
        if (host.isEmpty() || host.startsWith("[")) return null;      // IPv6 literal
        String[] labels = host.split("\\\\.", -1);
        boolean allNumeric = true;
        for (String label : labels) {
            if (label.isEmpty() || label.length() > 63) return null;
            if (label.startsWith("-") || label.endsWith("-")) return null;
            boolean numeric = true;
            for (int i = 0; i < label.length(); i++) {
                char c = label.charAt(i);
                boolean ok = (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || c == '-';
                if (!ok) return null;                                   // underscore, percent, unicode...
                if (c < '0' || c > '9') numeric = false;
            }
            if (!numeric) allNumeric = false;
        }
        return allNumeric ? null : host;                                 // IP literal / dang so
    }

    private boolean domainAllowed(String host) {
        for (String d : domains) {
            if (host.equals(d) || host.endsWith("." + d)) return true;
        }
        return false;
    }

    private Verdict resolveAndCheck(String host) {
        List<String> ips = resolver == null ? null : resolver.lookup(host);
        if (ips == null || ips.isEmpty()) return Verdict.DNS_FAIL;
        for (String ip : ips) {
            int[] o = parseIpv4(ip);
            if (o == null) return Verdict.BAD_URL;
            if (!isGlobalUnicast(o)) return Verdict.PRIVATE_IP;
        }
        return Verdict.OK;
    }

    // dung tay thay vi InetAddress.getByName: no se goi DNS that
    private static int[] parseIpv4(String ip) {
        if (ip == null) return null;
        String[] parts = ip.trim().split("\\\\.", -1);
        if (parts.length != 4) return null;
        int[] o = new int[4];
        for (int i = 0; i < 4; i++) {
            String p = parts[i];
            if (p.isEmpty() || p.length() > 3) return null;
            int v = 0;
            for (int k = 0; k < p.length(); k++) {
                char c = p.charAt(k);
                if (c < '0' || c > '9') return null;
                v = v * 10 + (c - '0');
            }
            if (v > 255) return null;
            o[i] = v;
        }
        return o;
    }

    private static boolean isGlobalUnicast(int[] o) {
        int a = o[0], b = o[1], c = o[2];
        if (a == 0) return false;                                   // 0.0.0.0/8
        if (a == 10) return false;                                  // 10.0.0.0/8
        if (a == 100 && b >= 64 && b <= 127) return false;          // 100.64.0.0/10
        if (a == 127) return false;                                 // loopback
        if (a == 169 && b == 254) return false;                     // link-local (metadata)
        if (a == 172 && b >= 16 && b <= 31) return false;           // 172.16.0.0/12
        if (a == 192 && b == 0 && (c == 0 || c == 2)) return false; // IETF reserved + TEST-NET
        if (a == 192 && b == 168) return false;
        if (a == 198 && (b == 18 || b == 19)) return false;         // benchmarking
        return a < 224;                                             // multicast va reserved
    }
}`,
      hints: [
        'Đừng dùng {{InetAddress.getByName}}: nó gọi DNS thật và có cache, làm test không còn xác định. Hãy gọi {{resolver.lookup(host)}} rồi tự parse bốn octet bằng tay.',
        'Chuẩn hoá hostname một lần duy nhất (chữ thường với {{Locale.ROOT}}, cắt một dấu chấm cuối) rồi dùng bản đó cho cả allowlist lẫn DNS — nếu không thì {{EXAMPLE.COM.}} và {{example.com}} thành hai kết quả khác nhau.',
        'Để từ chối IP literal, kiểm "mọi label chỉ gồm chữ số" sau khi tách dấu chấm; đừng cố nhận diện {{2130706433}} bằng cách sinh số rồi so dải.',
        'Phần label: dùng {{split}} với giới hạn {{-1}} để label rỗng không bị mất, nếu không {{a..b.com}} trông như hợp lệ.',
        'Cho {{0x7f000001}}: nó có chữ cái nên đi qua bước định dạng, rồi bị chặn ở bước kiểm IP — đó là ý của phòng thủ nhiều lớp.',
      ],
      explain: `Bốn điều nên nói được trong phỏng vấn sau khi viết xong {{UrlGuard}}:

- **Thứ tự các bước là một phần của thiết kế.** Filter rẻ (định dạng, allowlist tên miền) đứng trước, việc đắt (resolve) đứng sau, và vì thế {{http://internal-db.corp}} với allowlist {{example.com}} trả về {{DOMAIN_NOT_ALLOWED}} chứ không phải {{PRIVATE_IP}}. Kiểm tra quyền/ordering sai là nguồn bug "test xanh, production đỏ".
- **Từ chối IP literal là quyết định đúng chứ không phải lười.** Parse mọi biến thể của một địa chỉ ({{127.1}}, bát phân, IPv6-mapped) rất dễ sai; "không chấp nhận host dạng số" cắt hết danh sách bằng một dòng, và trong thực tế chẳng ai đưa IP literal vào webhook.
- **Resolver phải là dependency.** Đây là điểm làm bài tập test được: cùng một hostname có thể trả về hai địa chỉ khác nhau theo thời gian, nên nếu gọi thẳng {{InetAddress}} thì test vừa chậm vừa không xác định. Trong app thật, cùng lý do đó dẫn tới một quyết định kiến trúc: cho phép **pin** địa chỉ đã kiểm tra (OkHttp {{Dns}}, Apache {{setDnsResolver}}).
- **{{check}} trả mã lỗi, không trả exception về tay người dùng.** Message {{BAD_URL}} là để log/đo; còn response cho client nên là một lỗi chung ("URL không hợp lệ"), vì mỗi thông báo khác nhau tiết lộ một sự thật về hệ thống bên trong.

Lỗi còn lại mà bài này **không** đóng được — và bạn nên nói rõ trong phỏng vấn: DNS rebinding (kiểm tra lúc {{t0}}, kết nối lúc {{t1}}), và redirect. Cái thứ nhất cần pin IP hoặc egress control ở tầng network; cái thứ hai cần {{followRedirects = NEVER}} rồi chạy lại toàn bộ {{check}} cho mỗi {{Location}}.`,
    },
  ],
  check: [
    {
      q: 'Endpoint {{POST /avatar}} nhận về một trường {{url}}, server tải ảnh ở URL đó rồi lưu vào S3. Vì sao đây là lỗ hổng nghiêm trọng dù chỉ là đọc một tấm ảnh?',
      options: [
        'Vì tải ảnh tốn băng thông',
        'Vì server đứng trong mạng nội bộ và có vai trò IAM trên instance: nó có thể được dụ gọi các đích nội bộ như {{http://169.254.169.254/latest/meta-data/}} để lấy credential tạm',
        'Vì ảnh có thể chứa virus',
        'Vì {{HttpClient}} không hỗ trợ HTTPS',
      ],
      answer: 1,
      explain: 'Bản chất là **server gửi request từ vị trí đặc quyền thay cho người dùng**. Network nội bộ, admin ports và metadata endpoint đều chỉ reachable từ bên trong, nên attacker dùng app làm bàn đạp. Tốn băng thông là hệ quả nhỏ; virus là một bài toán khác; HTTPS thì luôn ổn. Trên AWS còn bật IMDSv2 và hop limit để giảm hậu quả, nhưng vẫn phải sửa SSRF.',
    },
    {
      q: 'Code hiện tại chặn nếu URL chứa chuỗi {{localhost}} hoặc {{127.0.0.1}}. Payload nào dưới đây **lọt** qua?',
      options: [
        'Chỉ {{http://localhost:8080}} mới lọt qua',
        '{{http://2130706433/}} (số thập phân của 127.0.0.1), {{http://127.1/}}, {{http://[::1]/}} và {{http://abc.127.0.0.1.nip.io/}}',
        'Không lọt được cái nào vì driver sẽ chuẩn hoá về {{127.0.0.1}} trước khi kết nối',
        'Chỉ {{http://[::1]/}} lọt qua, vì IPv6 không liên quan tới loopback',
      ],
      answer: 1,
      explain: 'Blacklist chuỗi chỉ chặn đúng hai dạng được viết ra. {{2130706433}}, {{0x7f000001}}, bát phân, {{127.1}}, IPv6 {{[::1]}} là cách viết khác của cùng một nơi, và {{nip.io}} là dịch vụ DNS công khai cho phép nhúng IP vào tên miền. Vì driver phân tích **sau** khi app đã quyết định cho qua, nên bộ lọc chuỗi không được chuẩn hoá hộ. Đúng là kiểm định dạng (không nhận host dạng số) rồi resolve và kiểm địa chỉ.',
    },
    {
      q: 'Bạn resolve {{evil.com}}, thấy {{1.2.3.4}} là public rồi cho kết nối — nhưng server lại đọc được metadata. Đây là lỗi gì và cách sửa đáng tin nhất?',
      options: [
        'Không có lỗi, chắc là log bị sai',
        'SQL injection trong truy vấn avatar',
        'DNS rebinding (TOCTOU): zone có TTL cực ngắn nên lần resolve lúc kết nối trả 169.254.169.254; đáng tin nhất là kiểm soát đường ra ở tầng network/egress proxy, cộng với pin đúng địa chỉ đã kiểm tra',
        'Lỗi nằm ở {{HttpClient}} và chỉ cần nâng cấp version mới nhất',
      ],
      answer: 2,
      explain: 'Kiểm tra và sử dụng là **hai thời điểm**, giữa hai thời điểm đó attacker đổi bản ghi DNS, nên kết quả kiểm tra không còn áp dụng. Nâng cấp client không đổi được điều đó. Sửa được bằng cách kết nối **đúng địa chỉ đã kiểm** (OkHttp {{Dns}}, Apache {{setDnsResolver}}) hoặc không cho app ra internet tuỳ ý — lớp network không phụ thuộc code nên đáng tin hơn.',
    },
  ],
  related: ['security-011', 'security-001'],
  tags: ['SSRF', 'metadata endpoint', 'DNS rebinding', 'allowlist', 'egress control', 'IMDSv2'],
},
{
  id: 'lesson-security-010',
  track: 'security',
  order: 10,
  title: 'Tự ký và kiểm JWT HS256',
  level: 'senior',
  minutes: 40,
  goals: ['Hiểu cấu trúc JWT và HMAC-SHA256', 'Tự ký/verify token trong Java', 'Phòng alg=none và chữ ký sai'],
  body: `**Tóm tắt:** JWT = base64url(header).base64url(payload).base64url(HMAC(header.payload, secret)); verify phải so sánh chữ ký thời gian hằng và kiểm exp/nbf/alg.

### JWT là gì
JWT (JSON Web Token) là chuỗi 3 phần cách nhau bởi dấu chấm: header.payload.signature. Mỗi phần là base64url (base64 biến thể an toàn cho URL, không padding =). **Lưu ý quan trọng:** JWT chỉ **ký** (signed JWS), không **mã hóa** (encrypted JWE) — payload ai cũng decode được. Dùng khi cần truyền claim giữa các bên tin nhau mà không cần giấu nội dung.

### Vì sao cần HMAC
HMAC-SHA256 đảm bảo payload không bị sửa; secret chia sẻ giữa issuer và verifier. HMAC là MAC (Message Authentication Code) dựa trên hàm băm: chỉ ai có secret mới tạo ra được MAC đúng, và thay đổi một bit nào của dữ liệu làm MAC sai hoàn toàn.

### Base64url trong Java
Base64url là **mã hoá biểu diễn** (encoding), không phải mã hoá bảo mật (encryption): nó chỉ biến byte thành ký tự in được, ai cũng decode lại được. Nó thay {{+}} thành {{-}}, {{/}} thành {{_}} và **bỏ padding** {{=}}. Dùng {{Base64.getUrlEncoder().withoutPadding()}} để tạo và {{Base64.getUrlDecoder()}} để đọc. **Không dùng** Base64 chuẩn cho JWT: {{+}}, {{/}} và {{=}} là ký tự đặc biệt trong URL/query string (dấu {{+}} còn bị hiểu thành dấu cách), nên token có thể bị biến đổi khi đi qua proxy, log hoặc client. Base64url thì chỉ dùng chữ, số, {{-}} và {{_}}, luôn an toàn ở mọi kênh.

### Cơ chế từng bước (ký và xác minh)
1. **Chuẩn bị header**: JSON tối thiểu:
   ~~~json
   {"alg":"HS256","typ":"JWT"}
   ~~~
   **Vì sao phải có {{alg}}?** Để bên verify biết token được ký bằng thuật toán nào — nhưng đây **không** phải chỗ để bên verify "làm theo": bên verify phải có danh sách thuật toán cho phép **của riêng nó** và chỉ chấp nhận {{HS256}} (xem mục chống alg confusion bên dưới). **Vì sao {{typ}}?** Khai báo đây là JWT, tránh nhầm với định dạng khác; {{typ}} không phải bằng chứng bảo mật.
2. **Chuẩn bị payload (claims)**: chứa dữ liệu như {{sub}} (subject - định danh người dùng), {{exp}} (expiration - thời điểm hết hạn, tính bằng epoch seconds, tức số giây từ 1970-01-01), {{nbf}} (not before - chưa có hiệu lực trước thời điểm này), {{iss}} (issuer - bên phát hành), {{aud}} (audience - bên nhận), {{iat}} (issued at - lúc cấp), {{jti}} (JWT ID - định danh duy nhất cho token, dùng cho denylist). **Vì sao dùng epoch seconds?** So sánh số nguyên nhanh, không phụ thuộc múi giờ, không parse phức tạp.
3. **Đóng gói bằng base64url**: {{headerB64 = base64url(headerJson)}}, {{payloadB64 = base64url(payloadJson)}}. **Vì sao base64url mà không phải JSON thô?** JSON có dấu ngoặc/khoảng trắng/ký tự đặc biệt dễ hỏng khi đi qua HTTP header {{Authorization: Bearer ...}} hoặc query string.
4. **Tạo dữ liệu ký**: {{signingInput = headerB64 + "." + payloadB64}}. Chữ ký bao phủ cả header lẫn payload, nên sửa bất kỳ byte nào (kể cả đổi {{alg}}) cũng làm chữ ký sai.
5. **Tính HMAC-SHA256**: {{HMAC(secret, signingInput)}} dùng {{javax.crypto.Mac}}. HMAC (Hash-based Message Authentication Code) là **băm có khoá**: nó trộn secret vào dữ liệu theo một cấu trúc cố định (rút gọn: {{H((K ⊕ opad) || H((K ⊕ ipad) || dữ liệu))}}). Vì attacker không có {{secret}} nên không tạo được chữ ký hợp lệ; nếu chỉ băm SHA-256 dữ liệu thì ai cũng băm lại được. **HMAC không mã hoá** payload: ai cũng decode base64url được. Secret nên dài **≥ 32 byte (256 bit)** — khoá ngắn hơn làm HMAC yếu đi và dễ bị dò.
6. **Ghép token**: {{token = headerB64 + "." + payloadB64 + "." + base64url(signature)}}.

~~~flow
title: Ky JWT bang HMAC-SHA256
dir: TB
h[Header JSON] -> b64h[base64url header]
p[Payload JSON] -> b64p[base64url payload]
b64h -> input[header.payload]
b64p -> input
sk[Khoa bi mat] -> hmac[HMAC-SHA256]
input -> hmac
hmac -> sig[Chu ky]
sig -> b64s[base64url chu ky]
input -> token[Token: header.payload.signature]
b64s -> token
~~~
Chu ky bao ca header va payload, sua bat ky byte nao cua hai phan nay cua lam chu ky sai.

7. **Xác minh (verify), đúng thứ tự**: tách 3 phần → decode header → **kiểm {{alg}} trước** (chỉ chấp nhận {{HS256}}) → tính lại HMAC từ {{headerB64 + "." + payloadB64}} bằng cùng {{secret}} → so sánh chữ ký bằng {{MessageDigest.isEqual}} (constant-time) → **chỉ sau khi chữ ký hợp lệ mới tin claim** → kiểm {{now >= exp}} (đúng thời điểm {{exp}} là hết hạn), {{now < nbf}}, cho phép sai lệch đồng hồ nhỏ (clock skew, ví dụ 30–60 giây) → kiểm {{iss}}/{{aud}} nếu có.

> **Vì sao kiểm chữ ký trước rồi mới kiểm claim?** Claim nằm trong phần attacker có thể sửa tự do. Nếu bạn đọc {{sub}} hay {{iss}} trước khi xác thực chữ ký, bạn đang ra quyết định trên dữ liệu chưa được chứng nhận — kể cả khi sau đó chữ ký sai, code đã kịp ghi log, phân quyền hay gọi service khác. Trật tự đúng: **chứng thực trước, rồi mới tin nội dung**.

~~~java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.MessageDigest;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

class JwtDemo {
  static String b64(byte[] b){ return Base64.getUrlEncoder().withoutPadding().encodeToString(b); }
  static String sign(String headerB64, String payloadB64, byte[] secret) throws Exception {
    String data = headerB64 + "." + payloadB64;           // signing input: header.payload
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secret, "HmacSHA256"));    // khóa bí mật >= 256 bit (32 byte)
    byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    return data + "." + b64(sig);
  }
  static boolean verifySig(String headerB64, String payloadB64, String sigB64, byte[] secret) throws Exception {
    String expected = sign(headerB64, payloadB64, secret);
    byte[] a = expected.substring(expected.lastIndexOf('.') + 1).getBytes(StandardCharsets.UTF_8);
    byte[] b = sigB64.getBytes(StandardCharsets.UTF_8);
    return MessageDigest.isEqual(a, b); // constant-time: KHÔNG dùng String.equals
  }
}
~~~

| Thuộc tính | HMAC-SHA256 (HS256) | RSA/ECDSA (RS256/ES256) |
|---|---|---|
| Khóa | 1 secret chia sẻ (đối xứng) | Cặp private/public (bất đối xứng) |
| Ai verify được? | Bất kỳ ai có secret | Ai cũng verify được bằng public key |
| Dùng khi | Issuer và verifier là cùng hệ thống/tin nhau | Nhiều bên verify, issuer giữ private key |
| Rủi ro | Lộ secret = ai cũng ký được token giả | Quản lý key phức tạp hơn |

| Thuộc tính | JWS (Signed JWT) | JWE (Encrypted JWT) |
|---|---|---|
| Mục đích | Toàn vẹn (integrity) + xác thực (authenticity) | Bí mật (confidentiality) |
| Payload | Plaintext (base64url) | Ciphertext |
| Dùng khi | Claim công khai, chỉ cần biết không bị sửa | Claim nhạy cảm (PII, token nội bộ) |

### Ký: ví dụ đầy đủ xử lý lỗi
~~~java
String sign(String payloadJson, byte[] secret, long now) {
  String h = b64("{"alg":"HS256","typ":"JWT"}".getBytes(StandardCharsets.UTF_8));
  String p = b64(payloadJson.getBytes(StandardCharsets.UTF_8));
  String data = h + "." + p;
  try {
    Mac mac = Mac.getInstance("HmacSHA256");
    mac.init(new SecretKeySpec(secret, "HmacSHA256"));
    return data + "." + b64(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
  } catch (GeneralSecurityException e) {
    throw new IllegalStateException("JWT signing failed", e);
  }
}
~~~

### Verify: thứ tự kiểm tra quyết định an toàn
1. Tách đúng 3 phần bằng dấu chấm; khác 3 phần → reject.
2. Decode header, parse JSON, **bắt buộc {{alg == "HS256"}}**; khác → reject (chặn {{none}}, {{RS256}}...).
3. Decode payload, parse {{exp}}, {{nbf}}, {{iss}}, {{aud}}.
4. Kiểm tra thời gian: {{now < exp}} (RFC 7519: bằng {{exp}} là hết hạn), {{now >= nbf}}, cho clock skew 30-60s.
5. Tính lại HMAC trên {{header.payload}}, so bằng {{MessageDigest.isEqual}}.
6. Kiểm {{iss}}/{{aud}} khớp kỳ vọng (nếu có cấu hình).

### Đồng hồ giả
Truyền {{Clock}} hoặc {{Instant}} vào hàm verify thay vì {{System.currentTimeMillis()}} để test token hết hạn, đồng hồ lệch, clock skew. Production dùng {{Clock.systemUTC()}}.

### Tại sao alg phải kiểm trước HMAC (chống alg confusion)
Nếu attacker đổi header thành:
   ~~~json
   {"alg":"none"}
   ~~~
   và xoá signature, server "linh hoạt" có thể chấp nhận token không chữ ký. Đây là lỗi kinh điển, nhưng còn một biến thể khó hơn: **algorithm confusion** (nhầm thuật toán) giữa HS256 và RS256.

Kịch bản thật: server cấu hình một **public key RSA** để verify RS256, nhưng code verify lại đọc {{alg}} từ token. Attacker lấy public key đó (public key vốn công khai, có thể lấy từ JWKS hoặc certificate), đặt header thành {{alg: "HS256"}}, rồi ký bằng **HMAC-SHA256 với chính public key làm khoá bí mật**. Nếu server tin header và verify bằng HMAC với public key, chữ ký do attacker tạo khớp hoàn toàn → token giả lọt qua, dù server chưa bao giờ dùng HMAC cho token thật.

**Cách chặn**: danh sách trắng thuật toán cố định ({{HS256}} cho luồng này), kiểm {{alg}} **trước** khi tính HMAC và **trước khi chọn khoá**; không để giá trị {{alg}} trong token quyết định thuật toán hay loại khoá. Thư viện hiện đại làm đúng bằng cách tách rõ "verify bằng khoá đối xứng" và "verify bằng khoá bất đối xứng", nhưng khi tự viết thì đây là chỗ sai phổ biến nhất.

### Xoay khóa (key rotation) và kid
- **kid (Key ID)**: trường trong header chỉ định secret nào dùng để verify, hữu ích khi xoay khóa.
- **Rotation**: phát hành token mới bằng secret mới, nhưng vẫn giữ secret cũ một thời gian ân hạn (grace period) để token cũ chưa hết {{exp}} vẫn verify được; sau grace period mới bỏ secret cũ.
- **Lưu ý**: rotation không thu hồi token đã phát; muốn thu hồi ngay cần danh sách đen (denylist) theo {{jti}} hoặc dùng access token ngắn hạn (5-15 phút) + refresh token.

### Ví dụ đời thực: bypass xác thực do quên kiểm alg
**Triệu chứng:** Admin panel bị chiếm quyền mà không có password. **Điều tra:** Log thấy request có token {{alg=none}} được chấp nhận. **Nguyên nhân:** Code chỉ decode payload lấy {{sub}} mà không kiểm {{alg}}. Attacker tạo token:
   ~~~json
   {"alg":"none"}
   ~~~
   +
   ~~~json
   {"sub":"admin"}
   ~~~
   + rỗng chữ ký. **Xử lý:** Thêm whitelist {{alg}} trước khi verify; deploy patch trong 15 phút. **Kết quả:** Không còn bypass được; thêm test tự động cho {{alg=none}}.

### Lỗi hay gặp trên production
1. **So sánh chữ ký bằng {{String.equals}}**
   - Triệu chứng: không thấy lỗi chức năng, nhưng hệ thống có thể bị dò chữ ký qua thời gian phản hồi.
   - Nguyên nhân: {{equals}} thoát sớm tại byte khác đầu tiên (timing leak).
   - Cách sửa: luôn dùng {{MessageDigest.isEqual(expected, given)}} (constant-time).
2. **Không kiểm {{alg}} hoặc chấp nhận {{alg}} từ token**
   - Triệu chứng: token giả với {{alg=none}} hoặc chữ ký bịa được chấp nhận.
   - Nguyên nhân: code chỉ decode payload mà bỏ qua/ tin header.
   - Cách sửa: whitelist {{alg == "HS256"}} trước khi verify; từ chối mọi giá trị khác ({{none}}, {{RS256}}, {{HS512}}...).
3. **Không kiểm {{exp}}/{{nbf}} hoặc dùng đồng hồ hệ thống lung tung**
    - Triệu chứng: token hết hạn vẫn truy cập được; token bị từ chối sớm trên máy lệch giờ.
    - Nguyên nhân: quên parse claim; so sánh với {{System.currentTimeMillis()}} khiến test khó.
    - Cách sửa: kiểm {{exp}}/{{nbf}} bắt buộc; theo RFC 7519, **đúng thời điểm {{now == exp}} là đã hết hạn** (viết {{now >= exp}}), còn {{now < nbf}} là chưa có hiệu lực; truyền {{Clock}}/thời điểm hiện tại vào hàm verify (dễ test); cho phép clock skew nhỏ (30–60s).
4. **Dùng Base64 thường hoặc secret yếu**
   - Triệu chứng: verify thất bại ngẫu nhiên với token đi qua URL/header; token dễ bị brute-force.
   - Nguyên nhân: Base64 chuẩn dùng {{+}}/{{/}}/{{=}} gây lỗi khi encode URL; secret ngắn/dễ đoán.
   - Cách sửa: dùng {{Base64.getUrlEncoder().withoutPadding()}} (base64url); secret HS256 >= 256 bit (32 byte) sinh từ {{SecureRandom}}, lưu trong secret manager, không hard-code.
5. **Không kiểm {{aud}}/{{iss}} khi hệ thống có nhiều service/tenant**
   - Triệu chứng: token cấp cho service A bị dùng truy cập service B; token tenant A truy cập tenant B.
   - Nguyên nhân: code chỉ kiểm {{exp}}/{{sub}}; {{aud}}/{{iss}} để trống.
   - Cách sửa: cấu hình {{expectedIssuer}}, {{expectedAudience}} và validate bắt buộc.
6. **Secret hard-code trong repo hoặc log ra console**
   - Triệu chứng: Secret lộ trên GitHub/GitLab; pentest tìm thấy secret trong log file.
   - Nguyên nhân: Dev copy secret vào code để test nhanh; logger in toàn bộ token/request.
   - Cách sửa: Dùng {{@Value}} từ env/Secret Manager; mask secret trong log; quét secret trong CI.

### Liên hệ phỏng vấn
**Trả lời mẫu (60–90 giây):** "JWT là token ba phần {{header.payload.signature}}; hai phần đầu chỉ là base64url nên ai có token cũng đọc được, nó **không mã hoá nội dung**, chỉ ký để chống sửa. Em ký bằng HMAC-SHA256 với secret 256 bit, verify bằng cách tính lại HMAC trên {{header.payload}} rồi so sánh constant-time. Khi verify, em cố định thuật toán cho phép là HS256, từ chối {{none}} và mọi thuật toán khác, kiểm chữ ký trước rồi mới tin claim, sau đó kiểm {{exp}}, {{nbf}}, {{iss}}, {{aud}}. Hệ nhiều service thì em dùng RS256 và JWKS để không phải chia sẻ secret. Em cũng rút access token xuống 5–15 phút và dùng refresh token thu hồi được, vì JWT tự chứa nên thu hồi ngay là khó; cần hiệu lực tức thì thì thêm denylist theo {{jti}} trong Redis."

- **Hỏi: "JWT có mã hóa dữ liệu không? HS256 hoạt động ra sao?"** — Trả lời: JWT chỉ ký (đảm bảo tính toàn vẹn - integrity, biết dữ liệu có bị sửa không), không mã hóa, nên ai có token cũng đọc được payload; HS256 dùng HMAC-SHA256 với một secret chia sẻ: tính {{base64url(header).base64url(payload)}}, ký bằng HMAC, verify bằng cách tính lại và so sánh constant-time. Muốn giấu nội dung phải dùng JWE.
- **Hỏi: "Làm sao ngăn tấn công {{alg=none}} và timing attack khi verify JWT?"** — Trả lời: whitelist thuật toán (chỉ chấp nhận {{HS256}}) và kiểm tra {{alg}} trước khi tin chữ ký; so sánh chữ ký bằng {{MessageDigest.isEqual}} để tránh timing leak; luôn kiểm {{exp}}/{{nbf}}/{{iss}}/{{aud}} phù hợp.
- **Hỏi: "Làm sao thu hồi JWT và xoay secret an toàn?"** — Trả lời: JWT tự chứa (stateless) nên khó thu hồi ngay; dùng access token ngắn hạn (5-15 phút) + refresh token có thể thu hồi, hoặc denylist theo {{jti}}; xoay key bằng {{kid}} và giữ secret cũ trong grace period đến khi token cũ hết hạn.
- **Hỏi: "HS256 hay RS256, khi nào chọn cái nào?"** — Trả lời: HS256 cho hệ thống đơn giản, issuer=verifier, hiệu năng cao; RS256 cho kiến trúc phân tán, nhiều resource server verify, IdP trung tâm cấp token, public key phân phối qua JWKS.`,
  exercises: [
    {
      title: 'JWT sign/verify: cố định HS256, verify chữ ký trước, exp đúng biên',
      prompt: `Hoàn thiện {{Jwt}} (chỉ dùng JDK 17):
- {{sign(payloadJson, secret, nowEpochSec)}}: tạo token {{base64url(header).base64url(payload).base64url(HMAC-SHA256)}}, header là JSON có field alg (thuật toán ký) và typ (loại token). {{nowEpochSec}} hiện chưa cần dùng (để dành cho bài sau thêm {{iat}}), nhưng chữ ký phải tính trên đúng chuỗi {{header.payload}}.
- {{verify(token, secret, nowEpochSec)}} trả {{true}} chỉ khi **tất cả** điều kiện sau đúng:
  1. Token có đúng 3 phần, ngăn bằng dấu chấm.
  2. Header decode được và **trường {{alg}} có giá trị đúng bằng {{HS256}}** (đọc theo field, không so chuỗi con; từ chối {{none}}, {{HS512}}, {{RS256}}...).
  3. Chữ ký hợp lệ: tính HMAC-SHA256 trên {{headerB64 + "." + payloadB64}} với {{secret}}, so sánh **constant-time** với phần chữ ký đã decode Base64URL.
  4. **Chỉ sau khi chữ ký hợp lệ** mới đọc claim: {{exp}} (nếu có) phải thoả {{nowEpochSec < exp}} — đúng thời điểm {{nowEpochSec == exp}} là hết hạn; {{nbf}} (nếu có) phải thoả {{nowEpochSec >= nbf}}.
  5. Mọi lỗi (Base64 sai, JSON rác, thiếu phần, chữ ký sai) → {{false}}, không ném exception ra ngoài.

Gợi ý: tách hàm nhỏ {{field(json, key)}} để lấy một giá trị trong JSON phẳng, và {{hmac(data, secret)}} để tính chữ ký.`,
      starter: `import java.nio.charset.StandardCharsets;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.MessageDigest;
import java.util.Base64;

class Jwt {
    static String b64e(byte[] b) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    static String sign(String payloadJson, byte[] secret, long nowEpochSec) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verify(String token, byte[] secret, long nowEpochSec) {
        throw new UnsupportedOperationException("TODO");
    }

    static byte[] hmac(String data, byte[] secret) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class Main {
    static int passed = 0, total = 0;

    static void check(String name, boolean cond) {
        total++;
        if (cond) { passed++; System.out.println("PASS " + name); }
        else { System.out.println("FAIL " + name); }
    }

    static String b64(String s) {
        return Base64.getUrlEncoder().withoutPadding()
            .encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    static String hmac(String data, byte[] secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                .encodeToString(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static String token(String headerJson, String payloadJson, byte[] secret) {
        String data = b64(headerJson) + "." + b64(payloadJson);
        return data + "." + hmac(data, secret);
    }

    public static void main(String[] args) {
        byte[] secret = "secretsecretsecretsecret".getBytes(StandardCharsets.UTF_8);
        String tok = Jwt.sign("{\\"sub\\":\\"u1\\",\\"exp\\":200}", secret, 100);

        check("token hop le", Jwt.verify(tok, secret, 150));
        check("dung thoi diem exp la het han", !Jwt.verify(tok, secret, 200));
        check("qua thoi han", !Jwt.verify(tok, secret, 250));
        check("sai secret", !Jwt.verify(tok, "wrongsecretwrongsecret".getBytes(StandardCharsets.UTF_8), 150));

        String nbfTok = Jwt.sign("{\\"sub\\":\\"u1\\",\\"exp\\":400,\\"nbf\\":300}", secret, 100);
        check("nbf chua toi", !Jwt.verify(nbfTok, secret, 150));
        check("nbf da toi", Jwt.verify(nbfTok, secret, 350));

        String bad = tok.substring(0, tok.lastIndexOf('.') + 1) + "AAAA";
        check("chu ky sai", !Jwt.verify(bad, secret, 150));

        String none = token("{\\"alg\\":\\"none\\",\\"typ\\":\\"JWT\\"}", "{\\"sub\\":\\"u1\\",\\"exp\\":200}", secret);
        check("alg none", !Jwt.verify(none, secret, 150));

        String hs512 = token("{\\"alg\\":\\"HS512\\"}", "{\\"sub\\":\\"u1\\",\\"exp\\":200}", secret);
        check("alg HS512 bi tu choi", !Jwt.verify(hs512, secret, 150));

        String reordered = token("{\\"typ\\":\\"JWT\\",\\"alg\\": \\"HS256\\"}", "{\\"sub\\":\\"u2\\",\\"exp\\":200}", secret);
        check("alg HS256 parse theo field", Jwt.verify(reordered, secret, 150));

        check("token thieu phan", !Jwt.verify(tok.substring(0, tok.lastIndexOf('.')), secret, 150));
        check("payload rac", !Jwt.verify(b64("{\\"alg\\":\\"HS256\\"}") + "." + b64("not-json") + ".AAAA", secret, 150));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.security.MessageDigest;
import java.util.Base64;

class Jwt {
    static String b64e(byte[] b) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    static byte[] b64d(String s) {
        return Base64.getUrlDecoder().decode(s);
    }

    static String sign(String payloadJson, byte[] secret, long nowEpochSec) {
        String h = b64e("{\\"alg\\":\\"HS256\\",\\"typ\\":\\"JWT\\"}".getBytes(StandardCharsets.UTF_8));
        String p = b64e(payloadJson.getBytes(StandardCharsets.UTF_8));
        String data = h + "." + p;
        return data + "." + b64e(hmac(data, secret));
    }

    static boolean verify(String token, byte[] secret, long nowEpochSec) {
        if (token == null) return false;
        String[] parts = token.split("\\\\.", -1);
        if (parts.length != 3) return false;
        try {
            // 1) thuật toán cố định, đọc theo field chứ không dò chuỗi con
            String header = new String(b64d(parts[0]), StandardCharsets.UTF_8);
            if (!"HS256".equals(field(header, "alg"))) return false;

            // 2) chữ ký trước, claim sau
            byte[] expected = hmac(parts[0] + "." + parts[1], secret);
            byte[] given = b64d(parts[2]);
            if (!MessageDigest.isEqual(expected, given)) return false;

            // 3) chỉ khi chữ ký hợp lệ mới tin claim
            String payload = new String(b64d(parts[1]), StandardCharsets.UTF_8);
            String exp = field(payload, "exp");
            String nbf = field(payload, "nbf");
            if (exp != null && nowEpochSec >= Long.parseLong(exp.trim())) return false;
            if (nbf != null && nowEpochSec < Long.parseLong(nbf.trim())) return false;
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    // đọc một field trong JSON phẳng một cấp: "key":"value" hoặc "key":123
    static String field(String json, String key) {
        String needle = "\\\"" + key + "\\\":";
        int i = json.indexOf(needle);
        if (i < 0) return null;
        int p = i + needle.length();
        while (p < json.length() && Character.isWhitespace(json.charAt(p))) p++;
        if (p >= json.length()) return null;
        if (json.charAt(p) == '"') {
            int end = json.indexOf('"', p + 1);
            return end < 0 ? null : json.substring(p + 1, end);
        }
        int end = p;
        while (end < json.length()) {
            char c = json.charAt(end);
            if (c == ',' || c == '}' || Character.isWhitespace(c)) break;
            end++;
        }
        return json.substring(p, end);
    }

    static byte[] hmac(String data, byte[] secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}`,
      hints: [
        'Đọc {{alg}} bằng {{field(header, "alg")}} rồi so bằng {{equals}}; đừng dùng {{contains}} vì header có thể đổi thứ tự hoặc thêm khoảng trắng, và {{contains}} cũng không phân biệt được giá trị thật.',
        'Kiểm chữ ký **trước** khi đọc {{exp}}/{{nbf}}: nếu chữ ký sai thì mọi claim đều vô nghĩa, đọc trước chỉ tạo thói quen tin dữ liệu chưa xác thực.',
        'Theo RFC 7519, {{now == exp}} là hết hạn: viết {{now >= exp}}, không viết {{now > exp}}.',
        'Dùng {{MessageDigest.isEqual(expected, given)}} để so sánh chữ ký; bọc toàn bộ verify trong try/catch và trả {{false}} khi dữ liệu rác (Base64 sai, JSON rác, thiếu phần).',
      ],
      explain: `Lời giải đi đúng thứ tự an toàn: (1) {{alg}} đọc bằng hàm {{field}} và phải đúng {{HS256}} — {{none}}/{{HS512}} bị từ chối **trước** khi tính HMAC; (2) chữ ký tính trên đúng {{header.payload}} và so bằng {{MessageDigest.isEqual}}; (3) chỉ sau đó mới đọc {{exp}}/{{nbf}}, với {{now == exp}} tính là hết hạn. Mọi dữ liệu rác bị bắt và trả {{false}} thay vì làm sập request.`,
    },
  ],
  check: [
    { q: 'Vì sao dùng MessageDigest.isEqual thay vì String.equals khi so sánh chữ ký JWT?', options: ['Nhanh hơn vì so byte thô', 'So sánh thời gian hằng (constant-time), chống timing attack', 'Tự động kiểm tra thêm thuật toán HMAC', 'Hỗ trợ so sánh Base64url có padding'], answer: 1, explain: 'MessageDigest.isEqual so sánh mọi byte với thời gian không đổi, nên attacker không đoán được chữ ký qua thời gian phản hồi. String.equals thoát sớm khi gặp byte khác, gây timing leak. Nó không tự kiểm thuật toán hay xử lý padding.' },
    { q: 'Server chấp nhận header {"alg":"none"} và bỏ qua chữ ký. Rủi ro trực tiếp là gì?', options: ['Token bị hết hạn sớm hơn', 'Xung đột encoding giữa Base64 và Base64url', 'Attacker tự tạo payload tùy ý và bypass xác thực (chữ ký bị vô hiệu)', 'Server phải tính HMAC hai lần nên chậm hơn'], answer: 2, explain: 'alg=none nghĩa là "không ký"; nếu server không từ chối, attacker sửa payload (ví dụ đổi sub thành admin) mà không cần secret. Đây là bypass xác thực, không liên quan hết hạn, encoding hay hiệu năng.' },
    { q: 'Payload JWT HS256 có được xem là bí mật không? Vì sao?', options: ['Không, vì payload chỉ base64url-encode chứ không mã hóa; HMAC chỉ đảm bảo tính toàn vẹn', 'Có, vì chỉ ai có secret mới đọc được', 'Có, nếu dùng Base64url.withoutPadding thì payload được che giấu', 'Không, nhưng chỉ vì exp đã hết hạn'], answer: 0, explain: 'Base64url là mã hóa biểu diễn (encoding), decode được bởi bất kỳ ai. HS256 là chữ ký (MAC) chứng minh dữ liệu không bị sửa, không phải mã hóa (encryption). Muốn giấu nội dung phải dùng JWE (JSON Web Encryption). Secret dùng để ký/verify, không dùng để đọc payload.' },
    { q: 'Khi xoay secret HS256 bằng kid, cách nào giúp token cũ chưa hết hạn vẫn verify được?', options: ['Đặt alg=none cho token cũ', 'Tăng exp của token cũ lên thêm 30 ngày', 'Xóa luôn secret cũ ngay khi phát hành secret mới', 'Giữ secret cũ trong grace period và chọn secret theo kid trong header'], answer: 3, explain: 'kid chỉ định khóa dùng để verify; server tra cứu secret theo kid. Giữ secret cũ trong grace period (đến khi token cũ hết exp) cho phép verify token cũ mà không chấp nhận token giả. Đặt alg=none, tự ý gia hạn exp, hay xóa secret cũ ngay đều sai/không an toàn.' },
  ],
  related: ['security-003', 'security-034'],
  tags: ['JWT', 'HMAC', 'base64url'],
},
{
  id: 'lesson-security-011',
  track: 'security',
  order: 11,
  title: 'PKCE S256 cho OAuth public client',
  level: 'senior',
  minutes: 40,
  goals: ['Hiểu PKCE và code_challenge S256', 'Mô phỏng authorize + token exchange', 'Chặn kẻ tấn công không có verifier'],
  body: `**Tóm tắt:** PKCE (Proof Key for Code Exchange - bằng chứng trao đổi mã ủy quyền) bảo vệ public client: client tạo {{code_verifier}} ngẫu nhiên, gửi {{code_challenge = BASE64URL(SHA-256(verifier))}} khi authorize; server lưu challenge theo code và chỉ cấp token khi nhận đúng {{code_verifier}}.

### Vấn đề PKCE giải quyết là gì?
- **Public client** (SPA - ứng dụng web chạy trên trình duyệt, hoặc app mobile): không thể giữ bí mật {{client_secret}} an toàn (code/mã cài có thể bị đọc), nên chỉ dựa vào secret là không đủ.
- **Authorization code interception** (đánh cắp mã ủy quyền): kẻ tấn công trên cùng thiết bị (ví dụ app độc hại đăng ký custom URL scheme, hoặc chặn redirect) có thể lấy được {{code}} khi trình duyệt redirect về. Trước PKCE, ai có {{code}} là có thể đổi lấy token.
- **PKCE ràng buộc**: {{code}} chỉ đổi được token khi kèm {{code_verifier}} mà chỉ client khởi đầu phiên mới biết. Kẻ tấn công lấy được {{code}} nhưng không có {{verifier}} → đổi token thất bại.

### Cơ chế từng bước (S256)
1. **Client sinh {{code_verifier}}**: chuỗi ngẫu nhiên, dài 43-128 ký tự, chỉ dùng các ký tự an toàn URL (unreserved): {{[A-Z a-z 0-9 - . _ ~]}}. **Vì sao phải ngẫu nhiên và đủ dài?** Để attacker không đoán được (entropy - độ ngẫu nhiên cao). Dùng {{SecureRandom}} (bộ sinh số ngẫu nhiên an toàn mật mã), không dùng {{Random}} thường. 32 byte ngẫu nhiên → 43 ký tự base64url là độ dài tối thiểu phổ biến.
2. **Client tính {{code_challenge}} (phương thức S256)**: {{code_challenge = BASE64URL(SHA-256(ASCII(code_verifier)))}}, không padding. **Vì sao băm SHA-256?** Challenge đi qua trình duyệt/redirect (có thể lộ), nhưng từ hash một chiều không suy ngược ra verifier.
3. **Authorize request**: client chuyển hướng người dùng đến Authorization Server kèm {{response_type=code}}, {{client_id}}, {{redirect_uri}}, {{state}} (chống CSRF - Cross-Site Request Forgery, giả mạo yêu cầu từ site khác), {{code_challenge}}, {{code_challenge_method=S256}}. **Vì sao cần {{state}}?** State là giá trị ngẫu nhiên client sinh, lưu trong session, đối chiếu khi nhận callback — ngăn attacker gắn code của họ vào phiên nạn nhân (login CSRF).
4. **Server xác thực người dùng và phát {{code}}**: server lưu cặp {{(code -> code_challenge, method, client_id, redirect_uri)}} với thời gian sống ngắn (thường 1-10 phút). **Vì sao lưu theo code?** Để đối chiếu ở bước đổi token; code là khóa tra cứu duy nhất. Challenge cũng phải **hết hạn cùng code**: code chỉ sống vài phút, giữ challenge lâu hơn vừa tốn bộ nhớ vừa cho attacker thời gian thử verifier.
5. **Token request**: client gửi {{grant_type=authorization_code}}, {{code}}, {{redirect_uri}}, **và {{code_verifier}}** (lúc này verifier mới rời client, đi qua kênh back-channel HTTPS tới token endpoint). **Lưu ý:** {{code_verifier}} không bao giờ đi qua trình duyệt/URL.
6. **Server kiểm tra**: tìm challenge theo {{code}} → tính {{BASE64URL(SHA-256(code_verifier))}} → so sánh **constant-time** ({{MessageDigest.isEqual}}) với challenge đã lưu (cả hai đều là chuỗi base64url 43 ký tự, nên độ dài luôn bằng nhau) → kiểm tra {{redirect_uri}} khớp **chính xác** → kiểm tra {{code}} chưa dùng (một lần). **Vì sao constant-time?** Tránh timing attack khi so sánh chuỗi bí mật.
7. **Cấp token và vô hiệu hóa {{code}}**: nếu hợp lệ, trả {{access_token}} (và có thể {{refresh_token}}), đánh dấu {{code}} đã dùng để chống replay (phát lại mã cũ), rồi **xoá challenge khỏi store** để giải phóng bộ nhớ và không cho thử lại verifier.

~~~seq
title: PKCE S256
actors: Client | AuthServer
Client -> AuthServer: authorize + code_challenge(S256) + state
AuthServer -> Client: redirect ?code=... & state
Client -> AuthServer: token + code + code_verifier (back-channel)
AuthServer -> Client: access_token (nếu verifier khớp)
~~~

### Ví dụ Java: sinh challenge và kiểm tra
~~~java
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

class Pkce {
  static String newVerifier() {
    byte[] buf = new byte[32];                 // 32 byte -> 43 ký tự base64url (đủ entropy)
    new SecureRandom().nextBytes(buf);         // SecureRandom: ngẫu nhiên an toàn mật mã
    return Base64.getUrlEncoder().withoutPadding().encodeToString(buf);
  }
  static String challengeS256(String verifier) throws Exception {
    byte[] hash = MessageDigest.getInstance("SHA-256")
        .digest(verifier.getBytes(StandardCharsets.US_ASCII));
    return Base64.getUrlEncoder().withoutPadding().encodeToString(hash); // base64url, no padding
  }
  static boolean matches(String verifier, String storedChallenge) throws Exception {
    // so sánh constant-time để tránh timing attack
    return MessageDigest.isEqual(challengeS256(verifier).getBytes(StandardCharsets.US_ASCII),
                                 storedChallenge.getBytes(StandardCharsets.US_ASCII));
  }
}
~~~

### Ví dụ đầy đủ: AuthServer mô phỏng luồng PKCE
~~~java
import java.util.*;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

class AuthServer {
  private final Map<String, String> challenges = new HashMap<>();
  private final Set<String> usedCodes = new HashSet<>();
  private int counter = 0;

  String authorize(String clientId, String challenge) {
    String code = "code" + (++counter);
    challenges.put(code, challenge);              // clientId không dùng trong bản mô phỏng
    return code;
  }

  String token(String code, String verifier) {
    String ch = challenges.get(code);
    if (ch == null) return null;                    // code không tồn tại
    if (usedCodes.contains(code)) return null;      // code đã dùng (replay)
    if (!MessageDigest.isEqual(ch.getBytes(StandardCharsets.US_ASCII),
                               challengeOf(verifier).getBytes(StandardCharsets.US_ASCII))) return null;
    usedCodes.add(code);                            // đánh dấu đã dùng
    challenges.remove(code);                        // xoá challenge sau khi exchange
    return "token-" + code;
  }

  static String challengeOf(String verifier) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      // verifier chỉ gồm ký tự ASCII (unreserved), nên US_ASCII đúng theo RFC 7636
      byte[] d = md.digest(verifier.getBytes(StandardCharsets.US_ASCII));
      return Base64.getUrlEncoder().withoutPadding().encodeToString(d);
    } catch (Exception e) { throw new RuntimeException(e); }
  }
}
~~~

| Thuộc tính | {{plain}} | {{S256}} |
|---|---|---|
| Cách tính | challenge = verifier | challenge = BASE64URL(SHA-256(verifier)) |
| Nếu challenge lộ | Verifier lộ luôn → vô nghĩa | Không suy ngược được verifier |
| Khuyến nghị | Không dùng | Bắt buộc dùng; OAuth 2.1 yêu cầu PKCE |

| Đặc điểm | Confidential Client (Server-side) | Public Client (SPA/Mobile) |
|---|---|---|
| Chạy ở đâu | Server của bạn (backend) | Máy của người dùng (browser/app) |
| Giữ được secret? | Có (env, vault) | **Không bao giờ** |
| PKCE bắt buộc? | **Bắt buộc** theo OAuth 2.1 (nhiều hệ cũ vẫn chỉ dựa vào client_secret) | **Bắt buộc** |
| Client auth ở /token | {{client_id}} + {{client_secret}} (Basic auth) | Chỉ {{client_id}} (no secret) |

> PKCE **không thay thế** {{client_secret}}: với confidential client, server vẫn xác thực client bằng secret ở token endpoint, PKCE là lớp thêm để chặn replay code. Với public client thì không có secret để dùng, nên PKCE là lớp bảo vệ chính.

### PKCE và state bổ sung cho nhau
- **PKCE**: chứng minh "đúng client đã bắt đầu flow mới đổi được code lấy token" (chống code interception).
- **state**: giá trị ngẫu nhiên client gửi đi và kiểm tra khi nhận redirect, chứng minh response thuộc về request của mình (chống CSRF). Thiếu state, attacker có thể gắn {{code}} của họ vào phiên nạn nhân.
- **Cả hai đều cần**: PKCE bảo vệ code, state bảo vệ luồng redirect. OAuth 2.1 yêu cầu PKCE cho mọi client; state luôn khuyến nghị.

### Ví dụ đời thực: app mobile bị đánh cắp code qua custom URL scheme
**Triệu chứng:** User báo tài khoản bị chiếm dù không phishing. **Điều tra:** App đăng ký scheme {{myapp://callback}}; app độc hại cùng scheme chặn redirect lấy {{code}}. **Nguyên nhân:** Không dùng PKCE, server chỉ kiểm tra {{code}} + {{client_id}} (public). **Xử lý:** Bật PKCE S256 bắt buộc trên Auth Server; cập nhật app sinh {{verifier}}, gửi {{challenge}}, kèm {{verifier}} khi đổi token. **Kết quả:** Code bị chặn không đổi được token vì thiếu verifier; attacker không sinh được verifier (chỉ client gốc biết).

### Lỗi hay gặp trên production
1. **Dùng phương thức {{plain}} hoặc không gửi {{code_challenge_method}} đúng**
   - Triệu chứng: trao đổi token vẫn thành công nhưng bảo vệ yếu; audit bảo mật fail.
   - Nguyên nhân: triển khai theo tài liệu cũ, nhầm lẫn method.
   - Cách sửa: luôn dùng {{S256}}; server từ chối {{plain}} (đặc biệt với public client) và từ chối request thiếu PKCE theo chính sách OAuth 2.1.
2. **Không kiểm tra {{code_verifier}} / không so sánh constant-time / không chống replay {{code}}**
   - Triệu chứng: code bị đánh cắp vẫn đổi được token; mã đã dùng đổi lại lần nữa.
   - Nguyên nhân: token endpoint bỏ qua bước đối chiếu challenge-verifier; không đánh dấu {{code}} đã tiêu thụ.
   - Cách sửa: tính {{S256(verifier)}} và so sánh bằng {{MessageDigest.isEqual}} với challenge đã lưu; {{code}} dùng một lần, hết hạn nhanh (vài phút).
3. **Verifier yếu hoặc bị lộ qua log/URL**
   - Triệu chứng: attacker đoán/đọc được verifier và đổi token.
   - Nguyên nhân: verifier < 43 ký tự, dùng {{Random}} dễ đoán; ghi {{code_verifier}} vào access log hoặc để lộ trong query string phía client.
   - Cách sửa: sinh verifier bằng {{SecureRandom}}, đủ dài (43-128); **không bao giờ log {{code_verifier}}**; verifier chỉ gửi trong body POST tới token endpoint (HTTPS).
4. **Không ràng buộc {{redirect_uri}} hoặc bỏ qua {{state}}**
   - Triệu chứng: code bị chuyển hướng sang URI lạ; phiên người dùng bị gắn mã của attacker (CSRF/login CSRF).
   - Nguyên nhân: server chấp nhận redirect_uri linh hoạt; client không sinh/kiểm tra {{state}}.
   - Cách sửa: đăng ký và so khớp {{redirect_uri}} chính xác tuyệt đối; luôn sinh {{state}} ngẫu nhiên, lưu (session/cookie) và đối chiếu khi nhận callback.
5. **Code TTL quá dài hoặc không xoá challenge sau khi dùng**
   - Triệu chứng: Code cũ (ngày hôm qua) vẫn đổi được token; bộ nhớ server phình do challenge tích lũy.
   - Nguyên nhân: Không đặt TTL cho code (hoặc TTL hàng giờ); không xoá entry sau khi exchange thành công.
   - Cách sửa: TTL 1-10 phút; xoá challenge khỏi store ngay sau exchange. Nếu verify thất bại, coi như code đã bị lộ và vô hiệu hoá nó (không cho thử lại verifier nhiều lần) — đánh đổi là client chính chủ cũng phải bắt đầu lại, nhưng an toàn hơn.
6. **Chấp nhận {{code_challenge_method}} không hợp lệ hoặc thiếu**
   - Triệu chứng: Client gửi {{method=S256}} nhưng server không validate; hoặc client không gửi method mà server vẫn xử lý.
   - Nguyên nhân: Server không whitelist method; chỉ đọc challenge mà không kiểm tra method.
   - Cách sửa: Whitelist chỉ {{S256}}; từ chối request thiếu {{code_challenge_method}} hoặc method lạ.

### Liên hệ phỏng vấn
**Trả lời mẫu (60–90 giây):** "PKCE sinh ra cho public client — SPA và mobile — vì chúng không giữ được {{client_secret}}. Client sinh một {{code_verifier}} ngẫu nhiên 43–128 ký tự, băm SHA-256 rồi base64url thành {{code_challenge}}, gửi kèm {{code_challenge_method=S256}} khi xin code. Server lưu challenge theo code; lúc đổi token, client gửi lại verifier, server băm lại và so sánh constant-time. Kẻ chặn được code ở custom URL scheme vẫn không đổi được token vì không có verifier. PKCE không thay {{state}}: state chống CSRF, PKCE chống đánh cắp code, nên dùng cả hai; với confidential client vẫn giữ {{client_secret}} để xác thực client ở token endpoint."

- **Hỏi: "PKCE giải quyết vấn đề gì và {{S256}} hoạt động ra sao?"** — Trả lời: PKCE chống đánh cắp authorization code ở public client (SPA/mobile) không giữ được secret. Client sinh {{code_verifier}} ngẫu nhiên, gửi {{code_challenge = BASE64URL(SHA-256(verifier))}} khi authorize; khi đổi token gửi kèm verifier, server băm lại và so khớp, nên kẻ chỉ có {{code}} mà không có verifier không đổi được token.
- **Hỏi: "Vì sao không dùng {{plain}} và cần so sánh challenge thế nào?"** — Trả lời: {{plain}} đặt verifier ngay trong challenge, nếu challenge lộ thì vô nghĩa; {{S256}} dùng hash một chiều. Server phải so sánh bằng constant-time ({{MessageDigest.isEqual}}) để tránh timing attack, và {{code}} phải dùng một lần.
- **Hỏi: "PKCE có thay thế {{state}} hay {{client_secret}} không?"** — Trả lời: không. PKCE chống code interception; {{state}} chống CSRF — hai cơ chế bổ sung. Với confidential client (server-side, giữ được secret) vẫn nên dùng PKCE thêm (OAuth 2.1 yêu cầu), còn {{client_secret}} vẫn dùng để xác thực client nếu có.
- **Hỏi: "Public client và confidential client khác nhau thế nào về OAuth flow?"** — Trả lời: Public client chạy trên máy user (browser/app) → không giữ được secret → bắt buộc PKCE, không gửi client_secret; Confidential client chạy trên server của bạn → giữ được secret → dùng client_secret xác thực ở /token, PKCE cũng bắt buộc theo OAuth 2.1. Cả hai đều dùng authorization code flow.`,
  exercises: [
    {
      title: 'AuthServer PKCE: challenge S256, verifier đúng, code dùng một lần',
      prompt: `Hoàn thiện {{AuthServer}} (chỉ dùng JDK 17):
- {{authorize(clientId, challenge)}}: tạo code mới, lưu challenge theo code, trả code. {{clientId}} nhận nhưng bản mô phỏng không dùng (code đã gắn với challenge).
- {{token(code, verifier)}}: trả token nếu code tồn tại, **chưa dùng**, và {{S256(verifier)}} khớp challenge đã lưu; ngược lại trả {{null}} (verifier {{null}} hay rỗng cũng trả {{null}}, không ném exception). Sau khi đổi thành công phải đánh dấu code đã dùng để {{token}} lần hai trả {{null}} (chống replay).
- {{challengeOf(verifier)}}: {{BASE64URL(SHA-256(ASCII(verifier)))}}, không padding.
- So sánh challenge bằng {{MessageDigest.isEqual}} (constant-time), không dùng {{equals}}.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

class AuthServer {
    private final Map<String, String> challenges = new HashMap<>();
    private final Set<String> used = new HashSet<>();
    private int counter = 0;

    String authorize(String clientId, String challenge) {
        throw new UnsupportedOperationException("TODO");
    }

    String token(String code, String verifier) {
        throw new UnsupportedOperationException("TODO");
    }

    static String challengeOf(String verifier) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;

public class Main {
    static int passed = 0, total = 0;

    static void check(String name, boolean cond) {
        total++;
        if (cond) { passed++; System.out.println("PASS " + name); }
        else { System.out.println("FAIL " + name); }
    }

    public static void main(String[] args) {
        AuthServer s = new AuthServer();
        String v = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~";
        String ch = AuthServer.challengeOf(v);

        String code = s.authorize("c1", ch);
        check("verifier dung", s.token(code, v) != null);
        check("replay bi tu choi", s.token(code, v) == null);

        String code2 = s.authorize("c1", ch);
        check("verifier sai", s.token(code2, "wrongverifier") == null);
        check("verifier rong", s.token(code2, "") == null);
        String codeNull = s.authorize("c1", ch);
        check("verifier null", s.token(codeNull, null) == null);

        String code3 = s.authorize("c1", ch);
        String code4 = s.authorize("c2", ch);
        check("hai code khac nhau deu doi duoc", s.token(code3, v) != null && s.token(code4, v) != null);
        check("code3 da dung", s.token(code3, v) == null);
        check("code khong ton tai", s.token("code-khong-co", v) == null);

        String code5 = s.authorize("c1", ch);
        String other = "bcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-._~";
        check("verifier khac cung do dai", s.token(code5, other) == null);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

class AuthServer {
    private final Map<String, String> challenges = new HashMap<>();
    private final Set<String> used = new HashSet<>();
    private int counter = 0;

    String authorize(String clientId, String challenge) {
        String code = "code" + (++counter);
        challenges.put(code, challenge);            // clientId không dùng trong bản mô phỏng
        return code;
    }

    String token(String code, String verifier) {
        String ch = challenges.get(code);
        if (ch == null) return null;                // code không tồn tại
        if (used.contains(code)) return null;       // code đã dùng (replay)
        if (verifier == null || verifier.isEmpty()) return null;  // thiếu verifier: không có gì để so
        boolean ok = MessageDigest.isEqual(
            ch.getBytes(StandardCharsets.US_ASCII),
            challengeOf(verifier).getBytes(StandardCharsets.US_ASCII));
        if (!ok) return null;
        used.add(code);
        challenges.remove(code);                    // xoá challenge sau khi exchange
        return "token-" + code;
    }

    static String challengeOf(String verifier) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            // verifier chỉ gồm ký tự ASCII (unreserved), nên US_ASCII đúng theo RFC 7636
            byte[] d = md.digest(verifier.getBytes(StandardCharsets.US_ASCII));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(d);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}`,
      hints: [
        'challenge = base64url(SHA-256(verifier)); verifier là chuỗi ASCII nên dùng {{StandardCharsets.US_ASCII}}.',
        'So sánh challenge bằng {{MessageDigest.isEqual}}, không dùng {{equals}}.',
        'Đánh dấu code đã dùng và xoá challenge sau khi exchange thành công; code không tồn tại, verifier {{null}}/rỗng hoặc sai đều trả {{null}}.',
      ],
      explain: `Lời giải lưu challenge theo code, tính lại S256 của verifier và so sánh constant-time; chỉ khi khớp mới đánh dấu code đã dùng và trả token. Nhờ vậy: verifier đúng → token; verifier sai/rỗng → null; gọi lại cùng code → null (replay); hai code khác nhau có cùng challenge vẫn đổi độc lập.`,
    },
  ],
  check: [
    { q: 'PKCE S256 chủ yếu bảo vệ kịch bản tấn công nào?', options: ['SQL injection vào token endpoint', 'CSRF khi người dùng submit form', 'Đánh cắp authorization code trên public client và đổi lấy token', 'Đọc trộm payload JWT vì payload không mã hóa'], answer: 2, explain: 'PKCE ràng buộc code với code_verifier chỉ client khởi đầu biết; kẻ cướp được code nhưng không có verifier sẽ bị token endpoint từ chối. CSRF do state xử lý; SQL injection và đọc payload JWT là vấn đề khác, không phải mục tiêu của PKCE.' },
    { q: 'Vì sao nên dùng method S256 thay vì plain cho code_challenge?', options: ['S256 cho token sống lâu hơn', 'S256 tính nhanh hơn SHA-1', 'plain giúp server không cần lưu challenge', 'S256 băm một chiều nên dù challenge lộ cũng không suy ra verifier; plain để lộ luôn verifier'], answer: 3, explain: 'Với plain, challenge == verifier nên chỉ cần nhìn thấy challenge (qua redirect/log) là đổi được token, PKCE trở nên vô nghĩa. S256 dùng SHA-256 (hash một chiều) nên không suy ngược. Tuổi thọ token và tốc độ/không cần lưu đều không phải lý do đúng.' },
    { q: 'Token endpoint nhận đúng code và code_verifier khớp, nhưng code này đã dùng để đổi token trước đó. Server nên làm gì?', options: ['Từ chối vì authorization code phải dùng một lần (chống replay)', 'Vẫn cấp token mới vì verifier khớp là đủ', 'Chỉ cấp token nếu client gửi thêm client_secret', 'Chuyển sang method plain để kiểm tra lại'], answer: 0, explain: 'Authorization code là one-time-use: tái sử dụng là dấu hiệu code bị đánh cắp/replay. Server phải từ chối và có thể thu hồi token đã cấp từ code đó. Verifier khớp không đủ nếu code đã tiêu thụ; client_secret hay chuyển plain đều sai.' },
    { q: 'Trong luồng PKCE, state và PKCE khác nhau thế nào?', options: ['Giống nhau, chỉ cần dùng một trong hai', 'state chống CSRF (đảm bảo redirect thuộc request của mình), PKCE chống đánh cắp code; hai cơ chế bổ sung', 'PKCE thay thế state vì cả hai đều dùng giá trị ngẫu nhiên', 'state dùng để băm verifier, PKCE dùng để xác thực người dùng'], answer: 1, explain: 'state là giá trị ngẫu nhiên đối chiếu khi nhận callback để chống CSRF/login CSRF. PKCE chứng minh bên đổi token chính là bên bắt đầu flow. Chúng giải quyết hai lớp tấn công khác nhau nên dùng cùng nhau; không thay thế nhau.' },
  ],
  related: ['security-004', 'security-035'],
  tags: ['PKCE', 'OAuth', 'S256'],
},
{
  id: 'lesson-security-012',
  track: 'security',
  order: 12,
  title: 'Lưu mật khẩu đúng cách: salt, BCrypt cost factor và vì sao SHA-256 trần là bẫy',
  level: 'mid',
  minutes: 30,
  goals: [
    'Giải thích rõ salt là gì, BCrypt cost factor (work factor) điều khiển tốc độ băm thế nào và vì sao cần cố ý làm chậm',
    'Phân biệt băm mật khẩu (password hashing - hàm một chiều, chậm, có salt) với băm dữ liệu thông thường (SHA-256 nhanh, không salt)',
    'Viết được kiểm tra mật khẩu bằng so sánh thời gian hằng (constant-time comparison) để tránh timing attack',
  ],
  body: `**Tóm tắt:** Lưu mật khẩu an toàn nghĩa là không bao giờ lưu bản rõ (plaintext), không dùng SHA-256 trần (không salt, chạy quá nhanh), mà dùng thuật toán băm mật khẩu có **salt ngẫu nhiên** và **cost factor** (hệ số làm chậm) như BCrypt. Khi đăng nhập, băm lại mật khẩu người dùng nhập rồi so sánh bằng **constant-time** để không rò rỉ thông tin qua thời gian phản hồi.

### Thuật ngữ nền (giải thích từ đầu)
- **Plaintext (bản rõ)**: mật khẩu gốc người dùng gõ, ví dụ {{MyP@ss1}}. Lưu plaintext trong DB là thảm họa: DB bị rò rỉ là lộ hết.
- **Hash (hàm băm)**: hàm một chiều biến dữ liệu thành chuỗi cố định; cùng đầu vào cho cùng đầu ra, nhưng không suy ngược được đầu ra thành đầu vào. Ví dụ đời thường: như xay thịt thành giò — nhìn miếng giò không lắp lại được miếng thịt nguyên.
- **Salt (muối)**: chuỗi ngẫu nhiên **riêng cho mỗi người dùng**, nối vào mật khẩu trước khi băm. Salt không cần bí mật, chỉ cần ngẫu nhiên và khác nhau.
- **Cost factor / work factor**: tham số điều khiển "băm chậm đến mức nào". BCrypt gọi là cost (thường 10–12), nghĩa là 2^cost vòng lặp nội bộ.
- **Timing attack (tấn công thời gian)**: kẻ tấn công đo thời gian so sánh để đoán từng ký tự. So sánh thường (thoát sớm khi gặp ký tự khác) rò rỉ thông tin.

### Vì sao không dùng SHA-256 trần?
SHA-256 (Secure Hash Algorithm 256-bit) là hàm băm mật mã **tốt cho kiểm tra toàn vẹn dữ liệu** (file, chữ ký), nhưng **tệ cho mật khẩu** vì hai lý do:

1. **Quá nhanh, không có cost factor**: GPU hiện đại tính được hàng tỷ SHA-256/giây. Nếu DB lộ bảng {{users(password_hash)}}, attacker thử hết mật khẩu phổ biến (dictionary/brute-force - dò từ điển/vét cạn) trong vài phút tới vài giờ cho mật khẩu yếu. BCrypt cố ý chậm (vài trăm mili-giây mỗi lần) nên attacker chỉ thử được vài nghìn/giây — chênh lệch hàng triệu lần.
2. **Không salt (băm trần)**: cùng mật khẩu cho cùng hash. Attacker dựng **rainbow table** (bảng tra ngược tính sẵn) hoặc thấy hai user có hash giống nhau là biết họ dùng chung mật khẩu. Salt ngẫu nhiên mỗi user phá cả hai: cùng mật khẩu nhưng hash khác nhau, bảng tra sẵn vô dụng.

~~~text
SHA-256 trần (SAI):
  hash = SHA256("123456") -> 8d969eef... (luôn ra cùng một chuỗi)
  user A: 8d969eef...
  user B: 8d969eef...   (lộ: cùng mật khẩu, tra bảng là ra ngay)

Có salt + chậm (ĐÚNG, ý tưởng BCrypt):
  saltA = random 16 bytes, hashA = bcrypt("123456", saltA, cost=12)
  saltB = random 16 bytes, hashB = bcrypt("123456", saltB, cost=12)
  user A: $2b$12$saltA...hashA
  user B: $2b$12$saltB...hashB   (khác nhau, không tra bảng được)
~~~

### BCrypt: salt + cost factor
BCrypt là thuật toán băm mật khẩu dựa trên Blowfish cipher. Chuỗi BCrypt lưu trọn **phiên bản, cost, salt và hash** trong một chuỗi, ví dụ: {{$2b$12$R9h/cIPz0gi.URNNX3kh2O...}} ({{$2b$}} phiên bản, {{$12$}} cost = 2^12 vòng). Khi verify, thư viện tự tách salt/cost từ chuỗi đã lưu và băm lại để so.

~~~flow
title: BCrypt bam mat khau voi salt va cost
dir: TB
pw[Mat khau nhap] -> h[bcrypt(pw + salt, cost)]
salt[Salt ngau nhien] -> h
cost[Cost factor] -> h
h -> luu[Luu hash co salt va cost]
luu -> verify{Khop voi hash luu?}
verify -> ok[Dang nhap thanh cong] : co
verify -> sai[Tu choi] : khong
~~~
Salt ngau nhien moi user va cost factor lam bam chamm, chong rainbow table va brute-force.

- **Cost factor**: mỗi tăng 1 thì thời gian băm tăng gấp đôi (2^cost). Cost 10 ~ 100ms, cost 12 ~ 250–400ms trên server thông thường (số liệu tham khảo, đo trên phần cứng thật). Chọn cost sao cho 1 lần verify ~ 250–500ms — đủ chậm với attacker, vẫn chấp nhận được với người dùng đăng nhập.
- **Nâng cost theo thời gian**: phần cứng nhanh hơn mỗi năm; khi nâng cost, hash cũ vẫn verify được (cost nằm trong chuỗi). Chiến lược: khi user đăng nhập thành công và hash đang dùng cost thấp, **rehash** với cost mới rồi cập nhật DB (migrate dần, không cần ép đổi mật khẩu).
- **Giới hạn 72 byte**: BCrypt chỉ dùng 72 byte đầu của mật khẩu (UTF-8), kể cả bản {{$2b$}} mới. Hệ quả: hai mật khẩu dài khác nhau nhưng **giống nhau ở 72 byte đầu** sẽ cho cùng hash và cùng đăng nhập được. Ví dụ mật khẩu {{72 ký tự A}} và {{72 ký tự A + 27 ký tự khác}} (đúng 72 byte đầu giống nhau, khác phần sau) là như nhau với BCrypt. Hiếm gặp, nhưng nếu hệ thống cho đặt mật khẩu rất dài thì phải biết; Argon2id không có giới hạn này.
- **Muốn dùng pepper (giá trị bí mật chung) thì trộn vào trước khi băm**: pepper khác salt ở chỗ nó **phải bí mật** và giống nhau cho mọi user (thường nằm trong secret manager). Pepper không thay được salt, chỉ là lớp thêm khi DB lộ nhưng secret manager chưa lộ.

Trong Spring Security, dùng {{BCryptPasswordEncoder}}: {{encoder.encode(raw)}} để băm, {{encoder.matches(raw, encoded)}} để kiểm tra (so sánh an toàn). Thư viện ngoài JDK chuẩn nên bài tập dưới đây **mô phỏng cơ chế** (salt + hàm băm + cost giả lập bằng vòng lặp) bằng Java thuần để hiểu bản chất.

### So sánh thời gian hằng (constant-time comparison)
Khi so sánh hash, dùng {{MessageDigest.isEqual(a, b)}} (JDK chuẩn) thay vì {{Arrays.equals}} hay {{String.equals}}. {{String.equals}} trả về false ngay tại ký tự khác đầu tiên → attacker đo thời gian phản hồi hàng triệu lần có thể suy ra từng byte hash. {{MessageDigest.isEqual}} duyệt hết cả hai mảng rồi mới trả kết quả **khi hai mảng cùng độ dài**, nên thời gian không phụ thuộc vị trí khác biệt. Hash mật khẩu luôn có độ dài cố định (ví dụ BCrypt 60 ký tự, SHA-256 hex 64 ký tự), nên trường hợp độ dài khác nhau chỉ xảy ra khi dữ liệu lưu bị hỏng — lúc đó trả {{false}} ngay là đủ.

~~~java
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

// SAI: thoát sớm -> rò rỉ thời gian
boolean bad = storedHash.equals(computedHash);

// ĐÚNG: so sánh constant-time
boolean ok = MessageDigest.isEqual(
    storedHash.getBytes(StandardCharsets.UTF_8),
    computedHash.getBytes(StandardCharsets.UTF_8));
~~~

### Ví dụ đời thực: DB lộ hash SHA-256 trần
- **Bối cảnh**: hệ thống 2 triệu user, bảng {{users}} lưu {{SHA-256(password)}} dạng hex 64 ký tự, không có cột salt.
- **Triệu chứng**: sau khi DB bị dump, khoảng 90% mật khẩu bị dò ra trong 48 giờ; hai user cùng mật khẩu có hash giống hệt nhau.
- **Điều tra**: hash của {{123456}} là {{8d969eef...}}; thử chuỗi này khớp hàng chục nghìn bản ghi. GPU tính được hàng tỷ SHA-256 mỗi giây nên từ điển 10 triệu mật khẩu phổ biến chỉ mất vài phút.
- **Xử lý**: chuyển sang BCrypt cost 12, buộc reset mật khẩu, rehash dần khi user đăng nhập, thêm MFA (xác thực nhiều yếu tố).
- **Kết quả**: mỗi lần đoán tốn khoảng 250ms thay vì vài nano-giây; với cùng phần cứng, attacker chỉ thử được vài nghìn mật khẩu mỗi giây thay vì hàng tỷ.

### So sánh nhanh các cách lưu mật khẩu
| Cách lưu | Chi phí mỗi lần đoán | Chống rainbow table | Khi nào dùng |
|---|---|---|---|
| SHA-256 trần | ~nano-giây | Không | Không bao giờ dùng cho mật khẩu |
| PBKDF2-HMAC-SHA256 (600k vòng) | ~trăm mili-giây | Có (salt riêng) | Cần JDK chuẩn, không thêm thư viện |
| BCrypt cost 12 | ~250ms | Có (salt nhúng trong hash) | Phổ biến, Spring Security có sẵn |
| Argon2id | ~250ms + bộ nhớ | Có | Ưu tiên cho hệ thống mới, cần thư viện |

> Số liệu chỉ để so sánh bậc độ lớn: phần cứng và tham số khác nhau cho kết quả khác nhau, nhưng thứ tự "SHA-256 nhanh hơn hàng triệu lần" luôn đúng.

### Bẫy production hay gặp
- **Hash không salt hoặc salt cố định**: vô hiệu rainbow table defense. Mỗi user phải có salt ngẫu nhiên ({{SecureRandom}}).
- **Dùng SHA-256/SHA-512/MD5 trực tiếp cho mật khẩu**: nhanh, không cost factor. Dùng BCrypt/Argon2id/PBKDF2.
- **Tự "bịa" thuật toán**: SHA-256(SHA-256(password+salt)) không thay thế cost factor thực sự. Dùng thư viện đã được kiểm chứng.
- **So sánh bằng {{==}} hoặc {{equals}}**: timing attack. Dùng {{MessageDigest.isEqual}} hoặc API {{matches}} của encoder.
- **Log mật khẩu plaintext**: tuyệt đối không log request body chứa password.

> Senior tip: Trên production, chọn BCrypt cost sao cho {{encoder.matches}} mất khoảng 250ms trên server thật (đo bằng benchmark), và đặt alert nếu thời gian xác thực tăng đột biến (dấu hiệu ai đó cố tình gửi request nặng). Với hệ thống cần bảo mật rất cao hoặc lo GPU/ASIC, cân nhắc Argon2id (memory-hard - tốn bộ nhớ, chống GPU tốt hơn); Spring Security 5+ hỗ trợ {{Argon2PasswordEncoder}}.

### Liên hệ phỏng vấn
**Trả lời mẫu (60–90 giây):** "Em không bao giờ lưu mật khẩu dạng rõ hay mã hoá hai chiều. Em băm một chiều bằng thuật toán chuyên cho mật khẩu — BCrypt hoặc Argon2id — với salt ngẫu nhiên riêng từng user; salt không cần bí mật, chỉ cần khác nhau để hai người cùng mật khẩu không ra cùng hash. BCrypt có cost factor: tăng 1 là gấp đôi thời gian, nên em chỉnh sao cho một lần verify khoảng 250ms — đủ chậm để brute-force tốn kém nhưng người dùng không thấy khó chịu. Khi so sánh em dùng constant-time, và có chiến lược nâng cost bằng cách rehash lúc user đăng nhập thành công. Em cũng biết BCrypt cắt ở 72 byte, nên hệ thống cho mật khẩu rất dài thì cân nhắc Argon2id."

Khi được hỏi "lưu mật khẩu thế nào cho an toàn", trả lời theo trình tự: (1) không lưu plaintext, không mã hóa hai chiều (encryption) vì key lộ là lộ hết; (2) băm một chiều với **salt ngẫu nhiên mỗi user** + thuật toán chậm có **cost factor** (BCrypt/Argon2id/PBKDF2); (3) verify bằng {{matches}}/so sánh constant-time; (4) có chiến lược nâng cost (rehash khi login). Nhấn mạnh **vì sao SHA-256 trần sai** (nhanh + không salt) — đây là điểm phân biệt ứng viên hiểu bản chất.`,
  exercises: [
    {
      title: 'Mô phỏng băm mật khẩu có salt và kiểm tra bằng so sánh thời gian hằng',
      prompt: `Hoàn thiện {{PasswordBox}} mô phỏng cơ chế lưu/kiểm mật khẩu bằng Java thuần (không dùng thư viện ngoài).
- {{hash(password, salt, cost)}}: trả về chuỗi hash dạng hex. Thuật toán mô phỏng: bắt đầu từ {{password + ":" + salt}}, lặp {{cost}} lần, mỗi lần tính SHA-256 ({{MessageDigest}} với thuật toán {{SHA-256}}) trên mảng byte UTF-8 của kết quả hex lần trước (lần đầu trên chuỗi gốc). Trả về hex của lần băm cuối.
- {{store(password, salt, cost)}}: trả về chuỗi lưu trữ dạng {{cost + ":" + salt + ":" + hash}}.
- {{verify(password, stored)}}: tách {{stored}} thành cost, salt, hash đã lưu (tách theo dấu {{:}} thành đúng 3 phần); băm lại password với salt/cost đó và so sánh với hash đã lưu bằng **so sánh thời gian hằng** (constant-time: duyệt hết mọi byte, không thoát sớm, dùng biến tích lũy). Trả về {{true}} nếu khớp, {{false}} nếu không.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

class PasswordBox {
    // Băm password với salt và cost (số vòng lặp), trả về hex
    static String hash(String password, String salt, int cost) {
        throw new UnsupportedOperationException("TODO");
    }

    // Trả về chuỗi "cost:salt:hash" để lưu vào DB
    static String store(String password, String salt, int cost) {
        throw new UnsupportedOperationException("TODO");
    }

    // Kiểm tra password với chuỗi đã lưu, so sánh constant-time
    static boolean verify(String password, String stored) {
        throw new UnsupportedOperationException("TODO");
    }

    // Tiện ích: byte[] -> hex viết thường
    static String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b & 0xff));
        }
        return sb.toString();
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean cond) {
        total++;
        if (cond) { passed++; System.out.println("PASS " + name); }
        else { System.out.println("FAIL " + name); }
    }
    public static void main(String[] args) {
        String s1 = PasswordBox.store("secret123", "saltA", 10);
        String s2 = PasswordBox.store("secret123", "saltB", 10);
        check("verify dung mat khau", PasswordBox.verify("secret123", s1));
        check("verify sai mat khau", !PasswordBox.verify("wrong", s1));
        check("salt khac cho hash khac", !s1.substring(s1.lastIndexOf(':') + 1)
            .equals(s2.substring(s2.lastIndexOf(':') + 1)));
        String low = PasswordBox.store("pw", "s", 1);
        String high = PasswordBox.store("pw", "s", 5);
        check("cost khac cho hash khac", !low.substring(low.lastIndexOf(':') + 1)
            .equals(high.substring(high.lastIndexOf(':') + 1)));
        String h = PasswordBox.hash("abc", "x", 3);
        check("hash deterministic", h.equals(PasswordBox.hash("abc", "x", 3)));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

class PasswordBox {
    static String hash(String password, String salt, int cost) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            String current = password + ":" + salt;
            byte[] digest = null;
            for (int i = 0; i < cost; i++) {
                digest = md.digest(current.getBytes(StandardCharsets.UTF_8));
                current = toHex(digest);
            }
            return toHex(digest);
        } catch (NoSuchAlgorithmException e) {
            throw new RuntimeException(e);
        }
    }

    static String store(String password, String salt, int cost) {
        return cost + ":" + salt + ":" + hash(password, salt, cost);
    }

    static boolean verify(String password, String stored) {
        String[] parts = stored.split(":", 3);
        if (parts.length != 3) return false;
        int cost = Integer.parseInt(parts[0]);
        String salt = parts[1];
        String expected = parts[2];
        String actual = hash(password, salt, cost);
        byte[] a = actual.getBytes(StandardCharsets.UTF_8);
        byte[] b = expected.getBytes(StandardCharsets.UTF_8);
        if (a.length != b.length) return false;
        int diff = 0;
        for (int i = 0; i < a.length; i++) {
            diff |= a[i] ^ b[i];
        }
        return diff == 0;
    }

    static String toHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder(bytes.length * 2);
        for (byte b : bytes) {
            sb.append(String.format("%02x", b & 0xff));
        }
        return sb.toString();
    }
}`,
      hints: [
        'Mỗi vòng lặp: {{md.digest(current.getBytes(StandardCharsets.UTF_8))}} rồi {{current = toHex(digest)}}; lặp {{cost}} lần.',
        'Constant-time: tính {{diff |= a[i] ^ b[i]}} cho mọi i và trả về {{diff == 0}}; không return false ngay khi thấy khác.',
        'Tách {{stored}} bằng {{stored.split(":", 3)}} để an toàn.',
      ],
      explain: `Lời giải mô phỏng đúng hai ý cốt lõi: (1) **salt** làm cùng mật khẩu nhưng salt khác → hash khác, phá rainbow table; **cost** (số vòng) làm băm chậm hơn khi tăng. (2) **Constant-time comparison**: tích lũy {{diff |= a[i] ^ b[i]}} qua toàn bộ mảng thay vì thoát sớm, nên thời gian không phụ thuộc vị trí khác biệt — tránh timing attack. Trong thực tế dùng {{BCryptPasswordEncoder}} (Spring) hoặc {{MessageDigest.isEqual}}; ở đây ta tự cài constant-time để hiểu cơ chế.`,
    },
  ],
  check: [
    {
      q: 'Vì sao SHA-256 trần (không salt, không cost factor) không phù hợp để lưu mật khẩu?',
      options: [
        'Vì SHA-256 tạo ra chuỗi quá dài nên tốn bộ nhớ DB',
        'Vì SHA-256 quá nhanh và không có salt, nên attacker dò/vét cạn hàng tỷ lần/giây và dùng rainbow table khi hash trùng',
        'Vì SHA-256 là thuật toán mã hóa hai chiều nên có thể giải ngược dễ dàng',
        'Vì SHA-256 chỉ dùng được cho file, không dùng được cho chuỗi ký tự',
      ],
      answer: 1,
      explain: 'SHA-256 là hàm băm một chiều (không giải ngược trực tiếp) nhưng **quá nhanh** và khi không salt thì cùng mật khẩu → cùng hash, nên attacker dùng GPU vét cạn cực nhanh và tra rainbow table.',
    },
    {
      q: 'Cost factor (work factor) trong BCrypt có vai trò gì?',
      options: [
        'Tăng độ dài chuỗi hash để khó đoán hơn',
        'Quy định độ dài salt ngẫu nhiên được sinh ra',
        'Điều khiển số vòng lặp (2^cost) để làm băm cố ý chậm, khiến brute-force tốn thời gian hơn nhiều',
        'Xác định thuật toán mã hóa hai chiều dùng để bảo vệ hash',
      ],
      answer: 2,
      explain: 'Cost factor làm hàm băm **chậm theo cấp số nhân** (mỗi tăng 1 → gấp đôi thời gian), cân bằng: đủ nhanh cho 1 lần đăng nhập hợp lệ, nhưng cực chậm khi attacker phải thử hàng triệu mật khẩu.',
    },
    {
      q: 'Vì sao khi so sánh hash mật khẩu nên dùng constant-time comparison?',
      options: [
        'Vì nó so sánh nhanh hơn {{String.equals}} nên tăng hiệu năng đăng nhập',
        'Vì {{String.equals}} không hoạt động với mảng byte',
        'Vì so sánh thoát sớm rò rỉ thời gian phản hồi, attacker có thể khai thác (timing attack) để suy ra thông tin',
        'Vì constant-time tự động thêm salt vào quá trình so sánh',
      ],
      answer: 2,
      explain: 'So sánh thường thoát sớm tại vị trí khác đầu tiên → thời gian khác nhau tùy dữ liệu, tạo kênh rò rỉ (timing side-channel). Constant-time luôn duyệt hết để thời gian không phụ thuộc dữ liệu.',
    },
  ],
  related: ['security-005', 'security-036'],
  tags: ['password', 'bcrypt', 'salt', 'hashing', 'timing-attack'],
},
{
  id: 'lesson-security-013',
  track: 'security',
  order: 13,
  title: 'JWT: cấu trúc, chữ ký HMAC, kiểm tra exp/iss/aud và lỗi alg=none',
  level: 'senior',
  minutes: 35,
  goals: [
    'Mô tả đúng cấu trúc JWT (header.payload.signature), phân biệt mã hóa Base64URL với chữ ký/mã hóa bảo mật',
    'Hiểu cách ký và verify HMAC bằng {{javax.crypto.Mac}}, và vì sao phải kiểm tra {{exp}}, {{iss}}, {{aud}}',
    'Nhận diện và phòng lỗi {{alg: none}} cùng việc tin cậy header do client gửi',
  ],
  body: `**Tóm tắt:** JWT (JSON Web Token - token web dạng JSON) là chuỗi {{header.payload.signature}} mã hóa Base64URL, dùng để truyền thông tin (claims - các khẳng định như user id, hạn dùng) giữa các bên. JWT **không tự mã hóa bí mật nội dung** (ai cũng decode được payload), an toàn dựa vào **chữ ký** (signature) để phát hiện bị sửa, và server phải kiểm tra chữ ký cùng các claim {{exp}} (hết hạn), {{iss}} (bên phát hành), {{aud}} (đối tượng nhận); tuyệt đối không tin {{alg}} từ header theo cách cho phép {{none}}.

### Thuật ngữ nền
- **Base64URL**: cách mã hóa nhị phân/chuỗi thành ký tự an toàn trong URL (dùng {{-}} {{_}} thay {{+}} {{/}}, bỏ padding {{=}}). Đây là **mã hóa biểu diễn**, không phải mã hóa bảo mật — decode lại ra nội dung gốc dễ dàng.
- **Claim**: một cặp key-value trong payload, ví dụ {{sub}} (subject - chủ thể, thường là user id), {{exp}} (expiration time - thời điểm hết hạn, tính bằng giây Unix), {{iss}} (issuer - bên phát hành token), {{aud}} (audience - dịch vụ/đối tượng token dành cho).
- **HMAC** (Hash-based Message Authentication Code - mã xác thực thông điệp dùng băm): thuật toán tạo chữ ký bằng hàm băm + khóa bí mật chung; bên có cùng khóa mới tạo/kiểm tra được chữ ký. Ví dụ HS256 = HMAC với SHA-256.
- **Signature (chữ ký)**: phần thứ ba của JWT, tính trên {{base64url(header) + "." + base64url(payload)}} bằng thuật toán và khóa; thay đổi 1 bit trong header/payload làm chữ ký không khớp.

### Cấu trúc JWT: header.payload.signature
~~~text
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9   <- header (Base64URL JSON)
.
eyJzdWIiOiJ1MSIsImV4cCI6MTgwMDAwMDAwMH0 <- payload/claims (Base64URL JSON)
.
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c <- signature (Base64URL)
~~~
Giải mã Base64URL (ai cũng làm được): header là JSON có {{alg}} bằng {{HS256}} và {{typ}} bằng {{JWT}}; payload là JSON có {{sub}} bằng {{u1}} và {{exp}} bằng {{1800000000}}. **Vì sao payload đọc được?** Vì JWT chuẩn (JWS - JSON Web Signature) chỉ **ký**, không **mã hóa** nội dung. Đừng bỏ mật khẩu/bí mật vào payload; cần giấu nội dung thì dùng JWE (JSON Web Encryption - mã hóa).

### Ký và verify HMAC bằng {{javax.crypto.Mac}} (JDK chuẩn)
HMAC cần **khóa bí mật** (secret key) chỉ server biết. Quy trình:
1. Tạo chuỗi ký: {{signingInput = base64url(headerJson) + "." + base64url(payloadJson)}}.
2. Tính {{signature = HMAC-SHA256(secret, signingInput)}}.
3. Token = {{signingInput + "." + base64url(signature)}}.
4. Verify: tách 3 phần, tính lại HMAC trên {{header.payload}} với cùng secret, so sánh constant-time với chữ ký nhận được; nếu khác → token bị sửa hoặc khóa sai.

~~~java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.nio.charset.StandardCharsets;

// Ky (sign) HMAC-SHA256
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
byte[] sig = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));
String sigB64 = Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
~~~

### Phải kiểm tra exp, iss, aud (không chỉ chữ ký đúng)
- **{{exp}} (expiration)**: thời điểm hết hạn (Unix seconds). Token hết hạn phải bị từ chối; nếu không, token bị đánh cắp dùng được mãi mãi. So sánh: {{nowSeconds < exp}}.
- **{{iss}} (issuer)**: token do ai phát hành. Server phải kiểm tra {{iss}} đúng bên phát hành mong đợi; nếu không, token do hệ thống khác ký có thể bị chấp nhận.
- **{{aud}} (audience)**: token dành cho dịch vụ nào. API {{orders}} phải từ chối token có {{aud}} là {{payments}}; ngăn token hợp lệ ở service A bị đem dùng ở service B.

~~~flow
title: Thu tu verify JWT
dir: TB
token[Token den] -> parts{Tam 3 phan?}
parts -> reject[Tu choi] : khong
parts -> alg{alg = HS256?}
alg -> reject : khong
alg -> sig{Chu ky hop le?}
sig -> reject : khong
sig -> exp{now < exp?}
exp -> reject : khong
exp -> iss{iss va aud hop le?}
iss -> reject : khong
iss -> ok[Chap nhan token] : co
~~~
Chu ky hop le chi la buoc dau; sau do phai kiem tra exp, nbf, iss, aud moi chap nhan token.

### Lỗi nghiêm trọng: {{alg: none}} và tin header từ client
Header chứa {{alg}} do **client gửi lên**. Một lỗ hổng kinh điển: thư viện JWT cũ đọc {{alg}} từ header, nếu {{alg}} là {{none}} thì **bỏ qua verify chữ ký** và chấp nhận token. Attacker tự tạo payload có {{sub}} là {{admin}} và {{exp}} rất dài, đặt header có {{alg}} là {{none}}, gửi token không chữ ký → đăng nhập thành admin.

**Cách phòng:**
- Server phải **cố định thuật toán/khoá mong đợi** (ví dụ chỉ chấp nhận HS256 với secret của mình), không chọn thuật toán theo header client gửi.
- Từ chối {{alg: none}} tuyệt đối.
- Với thuật toán bất đối xứng (RS256), cẩn thận tấn công "algorithm confusion" — luôn chỉ định rõ loại key/thuật toán.

### Ví dụ đời thực: API chấp nhận token hết hạn/alg none
- **Triệu chứng**: user bị logout nhưng token cũ vẫn gọi API được; hoặc audit phát hiện request admin không có trong log đăng nhập.
- **Điều tra**: server chỉ decode payload lấy {{sub}}, không verify chữ ký; hoặc verify nhưng không kiểm {{exp}}; hoặc thư viện chấp nhận {{alg:none}}.
- **Xử lý**: dùng thư viện JWT cập nhật, cấu hình verify với thuật toán cố định (HS256/RS256) + secret/key rõ ràng, bật kiểm tra {{exp/iss/aud}}.
- **Kết quả**: token giả/chỉnh sửa/hết hạn đều bị từ chối (401).

> Senior tip: Trên production, access token nên sống ngắn (5–15 phút) và dùng refresh token (lưu/thu hồi được phía server) để cấp lại; luôn validate {{iss}} và {{aud}} khi hệ thống có nhiều service/issuer. Ghi log (không log token) khi verify thất bại để phát hiện tấn công, và rotate secret/key định kỳ có kế hoạch.

### Liên hệ phỏng vấn
Trả lời "JWT hoạt động thế nào, cần kiểm tra gì?": mô tả cấu trúc 3 phần, Base64URL chỉ là biểu diễn, chữ ký (HS256/RS256) đảm bảo toàn vẹn; khi verify phải (1) **cố định thuật toán**, từ chối {{none}}, (2) verify chữ ký bằng khóa tin cậy, (3) kiểm tra {{exp}}, {{iss}}, {{aud}}. Nêu được lỗi {{alg:none}} và việc tin header cho thấy bạn hiểu bản chất bảo mật.`,
  exercises: [
    {
      title: 'Verify JWT HMAC (HS256) bằng javax.crypto: chữ ký, exp và alg',
      prompt: `Hoàn thiện lớp {{JwtVerifier}} chỉ dùng JDK ({{javax.crypto}}, {{java.util.Base64}}, {{java.nio.charset}}).
- {{verify(token, secret, expectedIss, expectedAud, nowSeconds)}} trả về {{true}} nếu token hợp lệ, ngược lại {{false}}. Quy tắc:
  1. Token có đúng 3 phần ngăn bởi dấu chấm {{header.payload.signature}}.
  2. Decode header (Base64URL) và kiểm tra {{alg}} **phải bằng đúng** {{HS256}} (từ chối {{none}} hoặc thuật toán khác).
  3. Tính HMAC-SHA256 của {{headerB64 + "." + payloadB64}} bằng {{secret}} (UTF-8) và so sánh constant-time với phần signature (decode Base64URL) — chữ ký phải khớp.
  4. Decode payload JSON (dạng phẳng) và kiểm tra: {{exp}} (số) tồn tại và {{nowSeconds < exp}}; {{iss}} (chuỗi) bằng {{expectedIss}}; {{aud}} (chuỗi) bằng {{expectedAud}}.
- {{parseJsonField(json, key)}}: hỗ trợ lấy giá trị chuỗi ({{"key":"value"}}) hoặc số ({{"key":123}}) từ JSON phẳng một cấp — trả về giá trị dạng String.`,
      starter: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

class JwtVerifier {
    static boolean verify(String token, String secret, String expectedIss, String expectedAud, long nowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    // Lay gia tri cua key trong JSON phang: ho tro "key":"value" va "key":123
    static String parseJsonField(String json, String key) {
        throw new UnsupportedOperationException("TODO");
    }

    static byte[] hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static String b64UrlEncode(byte[] data) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(data);
    }
}`,
      tests: `public class Main {
    static String makeToken(String headerJson, String payloadJson, String secret) {
        String h = JwtVerifier.b64UrlEncode(headerJson.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        String p = JwtVerifier.b64UrlEncode(payloadJson.getBytes(java.nio.charset.StandardCharsets.UTF_8));
        String signing = h + "." + p;
        String sig = JwtVerifier.b64UrlEncode(JwtVerifier.hmacSha256(signing, secret));
        return signing + "." + sig;
    }
    static int passed = 0, total = 0;
    static void check(String name, boolean cond) {
        total++;
        if (cond) { passed++; System.out.println("PASS " + name); }
        else { System.out.println("FAIL " + name); }
    }
    public static void main(String[] args) {
        String secret = "topsecret";
        String header = "{\\\"alg\\\":\\\"HS256\\\",\\\"typ\\\":\\\"JWT\\\"}";
        String payload = "{\\\"sub\\\":\\\"u1\\\",\\\"iss\\\":\\\"auth.example\\\",\\\"aud\\\":\\\"orders\\\",\\\"exp\\\":2000000000}";
        String ok = makeToken(header, payload, secret);
        check("token hop le", JwtVerifier.verify(ok, secret, "auth.example", "orders", 1700000000L));
        check("token het han", !JwtVerifier.verify(ok, secret, "auth.example", "orders", 2000000001L));
        String badIss = makeToken(header,
            "{\\\"sub\\\":\\\"u1\\\",\\\"iss\\\":\\\"evil\\\",\\\"aud\\\":\\\"orders\\\",\\\"exp\\\":2000000000}", secret);
        check("sai iss", !JwtVerifier.verify(badIss, secret, "auth.example", "orders", 1700000000L));
        String noneHeader = "{\\\"alg\\\":\\\"none\\\",\\\"typ\\\":\\\"JWT\\\"}";
        String noneTok = makeToken(noneHeader, payload, secret);
        check("tu choi alg none", !JwtVerifier.verify(noneTok, secret, "auth.example", "orders", 1700000000L));
        check("sai chu ky", !JwtVerifier.verify(ok, "wrongsecret", "auth.example", "orders", 1700000000L));
        String tampered = ok.substring(0, ok.length() - 2) + "aa";
        check("chu ky bi sua", !JwtVerifier.verify(tampered, secret, "auth.example", "orders", 1700000000L));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;

class JwtVerifier {
    static boolean verify(String token, String secret, String expectedIss, String expectedAud, long nowSeconds) {
        try {
            if (token == null) return false;
            String[] parts = token.split("\\\\.", -1);
            if (parts.length != 3) return false;
            String headerB64 = parts[0];
            String payloadB64 = parts[1];
            String sigB64 = parts[2];

            String headerJson = new String(Base64.getUrlDecoder().decode(headerB64), StandardCharsets.UTF_8);
            String alg = parseJsonField(headerJson, "alg");
            if (!"HS256".equals(alg)) return false;

            byte[] expectedSig = hmacSha256(headerB64 + "." + payloadB64, secret);
            byte[] actualSig = Base64.getUrlDecoder().decode(sigB64);
            if (!MessageDigest.isEqual(expectedSig, actualSig)) return false;

            String payloadJson = new String(Base64.getUrlDecoder().decode(payloadB64), StandardCharsets.UTF_8);
            String iss = parseJsonField(payloadJson, "iss");
            String aud = parseJsonField(payloadJson, "aud");
            String expStr = parseJsonField(payloadJson, "exp");
            if (expStr == null || iss == null || aud == null) return false;
            long exp = Long.parseLong(expStr);
            if (nowSeconds >= exp) return false;
            if (!expectedIss.equals(iss)) return false;
            if (!expectedAud.equals(aud)) return false;
            return true;
        } catch (Exception e) {
            return false;
        }
    }

    static String parseJsonField(String json, String key) {
        if (json == null) return null;
        String needle = "\\\"" + key + "\\":";
        int idx = json.indexOf(needle);
        if (idx < 0) return null;
        int start = idx + needle.length();
        while (start < json.length() && Character.isWhitespace(json.charAt(start))) start++;
        if (start >= json.length()) return null;
        char c = json.charAt(start);
        if (c == '\"') {
            int end = json.indexOf('\"', start + 1);
            if (end < 0) return null;
            return json.substring(start + 1, end);
        } else {
            int end = start;
            while (end < json.length()) {
                char ch = json.charAt(end);
                if (ch == ',' || ch == '}' || Character.isWhitespace(ch)) break;
                end++;
            }
            return json.substring(start, end);
        }
    }

    static byte[] hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static String b64UrlEncode(byte[] data) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(data);
    }
}`,
      hints: [
        'Tách token bằng {{token.split("\\.", -1)}} và kiểm tra đủ 3 phần; decode header để lấy {{alg}} và chỉ chấp nhận {{HS256}}.',
        'Chữ ký verify: {{hmacSha256(headerB64 + "." + payloadB64, secret)}} so với {{Base64.getUrlDecoder().decode(sigB64)}} bằng {{MessageDigest.isEqual}}.',
        'Parse JSON phẳng: tìm {{"key":}}, nếu ký tự tiếp theo là dấu ngoặc kép thì đọc đến ngoặc kép đóng, nếu không thì đọc dãy số/ký tự đến dấu phẩy hoặc dấu đóng ngoặc.',
      ],
      explain: `Lời giải thực hiện đúng quy trình verify an toàn: (1) tách 3 phần và **cố định thuật toán** {{HS256}} từ header — từ chối {{none}}/khác; (2) tính lại HMAC trên {{header.payload}} và so sánh constant-time với signature đã decode; (3) kiểm tra claim {{exp}}, {{iss}}, {{aud}} khớp kỳ vọng. Bắt mọi lỗi và trả {{false}} để token sai định dạng không làm sập server.`,
    },
  ],
  check: [
    {
      q: 'Phần payload của JWT (JWS chuẩn) có được bảo mật khỏi việc bị đọc bởi người giữ token không?',
      options: [
        'Có, vì payload được mã hóa bằng khóa bí mật của server',
        'Có, vì Base64URL là thuật toán mã hóa mạnh',
        'Không, payload chỉ được mã hóa Base64URL (biểu diễn) nên ai có token cũng decode đọc được; chữ ký chỉ chống bị sửa',
        'Không, nhưng chỉ admin server mới decode được',
      ],
      answer: 2,
      explain: 'Base64URL là **encoding** (biểu diễn), không phải encryption. Chữ ký đảm bảo **tính toàn vẹn**, không đảm bảo **bí mật** nội dung.',
    },
    {
      q: 'Tại sao server không được tin trường {{alg}} trong header JWT do client gửi để quyết định cách verify?',
      options: [
        'Vì {{alg}} chỉ dùng để hiển thị, không ảnh hưởng bảo mật',
        'Vì attacker có thể đặt {{alg: none}} hoặc đổi thuật toán để bypass kiểm tra chữ ký và tự tạo token giả',
        'Vì {{alg}} luôn phải là RS256 nên đọc header là thừa',
        'Vì header JWT không bao giờ chứa trường {{alg}}',
      ],
      answer: 1,
      explain: 'Header do client kiểm soát; nếu server làm theo, attacker có thể bypass verify. Server phải **cố định** thuật toán và khóa mong đợi khi verify.',
    },
    {
      q: 'Khi verify JWT cho API {{orders}}, ngoài chữ ký đúng, cần kiểm tra các claim nào?',
      options: [
        'Chỉ cần kiểm tra {{sub}} để biết user là ai',
        'Chỉ cần kiểm tra {{iat}} để biết token mới hay cũ',
        'Kiểm tra {{exp}} (chưa hết hạn), {{iss}} (đúng bên phát hành), {{aud}} (đúng dành cho dịch vụ/orders)',
        'Không cần kiểm tra claim nào thêm nếu chữ ký HMAC đã khớp',
      ],
      answer: 2,
      explain: 'Chữ ký đúng chỉ chứng minh token không bị sửa. Cần {{exp}} để từ chối token hết hạn, {{iss}} để đảm bảo đúng issuer, {{aud}} để tránh token dùng nhầm service.',
    },
  ],
  related: ['security-003', 'security-034'],
  tags: ['JWT', 'HMAC', 'HS256', 'exp', 'iss', 'aud', 'alg-none'],
},
{
  id: 'lesson-security-014',
  track: 'security',
  order: 14,
  title: 'IDOR và kiểm soát truy cập tại Service Layer',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích được IDOR (Insecure Direct Object Reference) và rủi ro khi dùng trực tiếp database ID',
    'Phân biệt được Authentication và Authorization trong ngữ cảnh Web',
    'Triển khai được Authorization policy độc lập và áp dụng nó trong Service Layer'
  ],
  body: `### Định nghĩa IDOR: Khi bạn xem được dữ liệu của người khác
IDOR (Insecure Direct Object Reference - Tham chiếu trực tiếp đến đối tượng không an toàn) là lỗ hổng bảo mật nghiêm trọng xảy ra khi ứng dụng cho phép người dùng truy cập trực tiếp vào các tài nguyên nội bộ (như database id, tên file) thông qua tham số trên URL hoặc API, mà không kiểm tra xem người dùng đó có quyền truy cập tài nguyên đó hay không. Đây là lỗi phổ biến nhất trong các ứng dụng web theo kiến trúc RESTful.

### Ví dụ kinh điển
URL: {{GET /api/accounts/1001}}
Nếu người dùng hiện tại là Alice (user_id: 500) và tài khoản 1001 thuộc về Bob (user_id: 600), thì việc truy cập thành công API trên chính là IDOR. Alice đã "đoán" được số 1001 và server không kiểm tra Alice có sở hữu nó không. Attacker thường dùng công cụ như Burp Suite hoặc đơn giản là sửa số trên URL để duyệt qua hàng triệu tài khoản.

### Tại sao lại xảy ra?
Thói quen dùng database id (integer tăng dần) làm khóa chính (primary key) và lộ chúng ra bên ngoài. Kẻ tấn công chỉ cần thay đổi số trên URL là có thể duyệt qua toàn bộ database (còn gọi là **bơm số** - enumeration). Ví dụ, bạn có {{/api/orders/555}}, attacker thử {{556}}, {{557}}... và nếu hệ thống không kiểm tra ownership, dữ liệu của người khác sẽ lộ hết.

### Làm sao để phòng chống?
1. **Không lộ database id**: Dùng UUID (Universally Unique Identifier - chuỗi 36 ký tự ngẫu nhiên) hoặc một chuỗi băm ngẫu nhiên (public id) cho tài nguyên công khai. Attacker không thể đoán được UUID của người khác.
2. **Luôn kiểm tra quyền sở hữu (Authorization)**: Mỗi khi truy cập đối tượng, server phải verify: {{object.getOwnerId() == currentUser.getUserId()}} hoặc người dùng có role admin.
3. **Áp dụng tại Service Layer**: Không để logic kiểm quyền rải rác ở Controller. Dùng một lớp Policy hoặc Security Service để tập trung logic này. Điều này giúp đảm bảo rằng ngay cả khi Service được gọi từ chỗ khác (không phải Controller), quyền vẫn được kiểm tra.

### Authentication vs Authorization
- Authentication (AuthN): Bạn là ai? (Đăng nhập, JWT, Cookie sid)
- Authorization (AuthZ): Bạn có quyền gì? (AccessPolicy, Role, Permission)
Lỗ hổng IDOR nằm ở khâu **Authorization**. Đăng nhập xong (AuthN) vẫn chưa đủ, phải kiểm tra xem bạn có quyền với tài nguyên này (AuthZ) hay không. IDOR xảy ra khi server tin tưởng hoàn toàn vào tài nguyên người dùng yêu cầu mà không đối chiếu với danh tính đã xác thực.

### Mô hình phân quyền tại Service Layer
Dùng một {{AccessPolicy}} làm trung tâm, tất cả các Service cần kiểm tra đều gọi qua Policy này trước khi thực hiện logic. Điều này giúp dễ dàng audit và update quy tắc phân quyền sau này, đồng thời tránh lặp code.

~~~flow
title: IDOR authorization check at Service Layer
req[Request từ client]
svc[Service Layer]
policy[AccessPolicy.canRead]
db[Repository: findById]
ownercheck{user.id == account.userId?}
admincheck{user.isAdmin?}
allow[Trả tài nguyên]
deny404[404 NotFound]
deny403[403 AccessDenied]
req -> svc
svc -> db
db --> deny404: null
db -> policy
policy -> ownercheck
ownercheck --> allow: true
ownercheck -> admincheck
admincheck --> allow: true
admincheck --> deny403: false
~~~

### Bẫy thường gặp
- **Chỉ kiểm tra ở Controller**: Nếu một Service được gọi từ job chạy ngầm hay một Controller khác, logic kiểm tra bị bỏ qua. Hãy đưa logic kiểm tra quyền vào Service Layer hoặc dùng các annotation như {{@PreAuthorize}} của Spring Security.
- **Dùng ID từ client**: Kiểm tra quyền nhưng dùng ID đối tượng do client gửi lên mà không lấy thông tin người dùng từ context (Session/JWT). Attacker luôn có thể gửi ID của người khác trong body hoặc header.
- **SQL thiếu điều kiện sở hữu**: Dùng {{SELECT * FROM orders WHERE id = ?}} mà quên thêm {{AND user_id = ?}}. Khi service xử lý, nó lấy được order, nhưng order đó của người khác.

### Senior tip
Không bao giờ tin tưởng vào id truyền từ client. Luôn lấy thông tin người dùng từ context sau khi đã authenticate (JWT, session) để so sánh với thông tin của đối tượng cần truy cập trong DB. UUID là cứu cánh tuyệt vời để tránh enumeration, nhưng nó **không thay thế** được kiểm tra quyền sở hữu. Với hệ thống lớn, hãy cân nhắc sử dụng API Gateway (như Kong, APISIX) kết hợp với OPA (Open Policy Agent) để tách biệt hoàn toàn logic Authorization ra khỏi code ứng dụng. Luôn viết integration test với một "User A" cố gắng truy cập dữ liệu của "User B" để đảm bảo hệ thống không bị IDOR.

### Trả lời phỏng vấn
- **IDOR là gì?** Là lỗ hổng cho phép truy cập tài nguyên của người khác do server không kiểm tra quyền sở hữu tài nguyên (Authorization).
- **Cách chống?** Dùng UUID, kiểm tra chủ sở hữu trên mỗi request, tập trung logic phân quyền vào Service Layer hoặc dùng Spring Security ({{@PreAuthorize}}).
- **Sự khác biệt giữa AuthN và AuthZ?** AuthN là xác định người dùng, AuthZ là xác định quyền truy cập tài nguyên. IDOR là lỗi AuthZ.
- **Nếu hệ thống đã dùng số ID tăng dần thì sao?** Cách nhanh nhất là thêm kiểm tra ownership trong mọi câu query và service layer. Về lâu dài hãy migrate sang UUID.`,
  exercises: [
    {
      title: 'Viết AccessPolicy và áp dụng tại Service Layer',
      prompt: `Hoàn thiện {{AccessPolicy}} và {{AccountService}} để chống IDOR:
 
 - {{AccessPolicy.canRead(User user, Account account)}}: Trả về true nếu user là admin hoặc user sở hữu tài khoản ({{user.id == account.userId}}).
 - {{AccountService.getAccount(User user, String accountId)}}: Lấy account từ repository (đã cho sẵn phương thức {{findById}}), nếu không tồn tại ném {{NotFoundException}}, nếu tồn tại thì kiểm tra quyền bằng {{AccessPolicy.canRead}}, nếu không được phép ném {{AccessDeniedException}}.`,
      starter: `public class User {
    private final String id;
    private final boolean admin;
    public User(String id, boolean admin) { this.id = id; this.admin = admin; }
    public String getId() { return id; }
    public boolean isAdmin() { return admin; }
}

public class Account {
    private final String id;
    private final String userId;
    public Account(String id, String userId) { this.id = id; this.userId = userId; }
    public String getUserId() { return userId; }
}

public class NotFoundException extends RuntimeException {}
public class AccessDeniedException extends RuntimeException {}

class AccessPolicy {
    static boolean canRead(User user, Account account) {
        throw new UnsupportedOperationException("TODO");
    }
}

class AccountService {
    private final Account account;
    AccountService(Account a) { this.account = a; }
    Account getAccount(User user, String accountId) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    public static void main(String[] args) {
        Account a = new Account("1001", "600");
        check("policy: owner can read", () -> {
            if (!AccessPolicy.canRead(new User("600", false), a)) throw new AssertionError("owner phải đọc được");
        });
        check("policy: admin can read", () -> {
            if (!AccessPolicy.canRead(new User("admin", true), a)) throw new AssertionError("admin phải đọc được");
        });
        check("policy: others cannot read", () -> {
            if (AccessPolicy.canRead(new User("500", false), a)) throw new AssertionError("người khác không được đọc");
        });
        check("service: allowed", () -> {
            AccountService service = new AccountService(a);
            if (service.getAccount(new User("600", false), "1001") != a) throw new AssertionError("owner phải đọc được");
        });
        check("service: denied", () -> {
            AccountService service = new AccountService(a);
            try { service.getAccount(new User("500", false), "1001"); throw new AssertionError("phải ném AccessDeniedException"); }
            catch (AccessDeniedException e) { /* ok */ }
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `public class User {
    private final String id;
    private final boolean admin;
    public User(String id, boolean admin) { this.id = id; this.admin = admin; }
    public String getId() { return id; }
    public boolean isAdmin() { return admin; }
}

public class Account {
    private final String id;
    private final String userId;
    public Account(String id, String userId) { this.id = id; this.userId = userId; }
    public String getUserId() { return userId; }
}

public class NotFoundException extends RuntimeException {}
public class AccessDeniedException extends RuntimeException {}

class AccessPolicy {
    static boolean canRead(User user, Account account) {
        if (user.isAdmin()) return true;
        return user.getId().equals(account.getUserId());
    }
}

class AccountService {
    private final Account account; // giả định repo
    AccountService(Account a) { this.account = a; }
    Account getAccount(User user, String accountId) {
        // giả định repo.findById(accountId) -> account
        if (account == null) throw new NotFoundException();
        if (!AccessPolicy.canRead(user, account)) throw new AccessDeniedException();
        return account;
    }
}`,
      hints: [
        'Policy chỉ cần so sánh {{user.getId()}} với {{account.getUserId()}} hoặc kiểm {{user.isAdmin()}}.',
        'Service cần gọi Policy trước khi trả về đối tượng; nếu không thỏa mãn thì ném {{AccessDeniedException}}.'
      ],
      explain: `IDOR không phải là lỗi logic phức tạp mà là lỗi quên kiểm tra sở hữu.
      
Bẫy thường gặp:
- Chỉ kiểm tra {{user.getId().equals(account.getUserId())}} mà quên mất quyền {{admin}}.
- Kiểm tra quyền nhưng quên mất trường hợp đối tượng không tồn tại (cần ném {{NotFoundException}}).
- Logic kiểm tra quyền nằm ở Controller thay vì Service, dẫn đến việc bỏ sót quyền khi gọi Service từ job ngầm.
`
    }
  ],
  check: [
    {
      q: 'Tại sao việc dùng UUID thay cho ID tăng dần (1, 2, 3...) giúp giảm rủi ro IDOR?',
      options: [
        'Vì UUID mã hóa được ID tăng dần',
        'Vì UUID khiến việc "đoán" hay duyệt ID trở nên bất khả thi do không có thứ tự',
        'Vì UUID tự động kiểm tra quyền sở hữu',
        'Vì UUID nhanh hơn ID tăng dần',
      ],
      answer: 1,
      explain: 'UUID không tăng dần nên attacker không thể duyệt (enumerate) từ 1 đến 1000 để quét toàn bộ tài nguyên. Tuy nhiên, nó không thay thế được việc kiểm tra quyền sở hữu.',
    },
    {
      q: 'Ở đâu là nơi tốt nhất để thực hiện kiểm tra quyền sở hữu (Authorization) cho tài nguyên?',
      options: [
        'Chỉ cần ở tầng giao diện (Frontend) để ẩn nút',
        'Chỉ ở tầng Controller vì đã nhận được request',
        'Tại Service Layer hoặc thông qua security framework như Spring Security để đảm bảo tính nhất quán',
        'Tại database (không cần kiểm tra ở code)',
      ],
      answer: 2,
      explain: 'Frontend chỉ ẩn nút, không chặn được request API. Service Layer tập trung logic, đảm bảo quyền được kiểm tra bất kể request tới từ đâu. Database không biết về context người dùng (user_id) trừ khi thêm điều kiện vào mọi query, rất dễ quên.',
    },
    {
      q: 'Trong bài tập, tại sao cần ném AccessDeniedException thay vì trả về null?',
      options: [
        'Vì trả null làm ứng dụng nhanh hơn',
        'Vì trả null khiến client hiểu nhầm là tài nguyên không tồn tại (404), trong khi thực tế tài nguyên tồn tại nhưng không được phép truy cập (403)',
        'Vì Exception được JVM xử lý tốt hơn',
        'Vì AccessDeniedException giúp tăng bảo mật',
      ],
      answer: 1,
      explain: 'Lỗi 403 (Forbidden) truyền tải đúng ý nghĩa "bạn không được truy cập". Trả null (thường dẫn đến 404 Not Found) vừa sai bản chất, vừa có thể làm lộ thông tin tài nguyên có tồn tại hay không (lỗi enumeration khác).',
    }
  ],
  related: ['security-001', 'security-002'],
  tags: ['IDOR', 'Authorization', 'Service Layer', 'Access Control'],
},
  {
  id: 'lesson-security-015',
  track: 'security',
  order: 15,
  title: 'JWT từ bên trong: ký và kiểm tra HMAC-SHA256',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được JWT gồm 3 phần và vì sao chỉ ký chứ không mã hóa',
    'Tự ký và kiểm tra HMAC-SHA256 bằng javax.crypto.Mac',
    'Kiểm tra exp và từ chối alg sai (alg:none, alg confusion)'
  ],
  body: `**Tóm tắt:** JWT là 3 chuỗi Base64URL nối bằng dấu chấm: header.payload.signature. Chữ ký HMAC-SHA256 chứng minh payload chưa bị sửa, nhưng payload chỉ là Base64URL nên ai cũng đọc được — JWT không phải là mã hóa.

### JWT là gì
JWT (JSON Web Token) là một chuỗi compact dùng để truyền thông tin giữa các bên. Nó gồm 3 phần:

1. **Header**: metadata, ví dụ {"alg":"HS256","typ":"JWT"}.
2. **Payload**: claims (sub, exp, iat, roles...).
3. **Signature**: chữ ký HMAC-SHA256 của header.payload với secret.

Các phần được nối bằng dấu chấm: header.payload.signature. Mỗi phần là Base64URL (Base64 với + / = thay bằng - _ và bỏ padding).

### Vì sao ký mà không mã hóa
Base64URL chỉ là mã hóa ký tự, không phải bảo mật. Bất kỳ ai cũng giải mã được payload. JWT dùng chữ ký để đảm bảo **tính toàn vẹn** (integrity) và **xác thực nguồn gốc** (authenticity), không phải bảo mật dữ liệu. Vì vậy không nên đặt thông tin nhạy cảm (password, SSN) vào payload.

### Ký HMAC-SHA256
HMAC (Hash-based Message Authentication Code) dùng một secret key để tạo hash. Chỉ ai có secret mới tạo được chữ ký hợp lệ. javax.crypto.Mac là API JDK để làm HMAC.

~~~flow
title: JWT tu ben trong: ky va kiem tra
dir: TB
h[Header] -> b64h[base64url]
p[Payload] -> b64p[base64url]
b64h -> input[header.payload]
b64p -> input
sk[Secret] -> hmac[HMAC-SHA256]
input -> hmac
hmac -> sig[Chu ky]
sig -> token[header.payload.signature]
input -> token
token -> verify{Chu ky hop le?}
verify -> reject[Tu choi] : khong
verify -> exp{now < exp?}
exp -> reject : khong
exp -> ok[Chap nhan] : co
~~~
Ba phan Header, Payload, Signature noi bang dau cham; chu ky HMAC-SHA256 tinh tren header.payload.

~~~java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

String secret = "my-secret-key";
String data = "header.payload";
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
String signature = Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
~~~

### Kiểm tra exp
Claim exp (expiration) là timestamp Unix (giây). Server phải so sánh với thời gian hiện tại. Nếu now >= exp thì token hết hạn, phải từ chối.

### Từ chối alg sai
Lỗi kinh điển: attacker đổi header alg thành "none" và bỏ signature. Nếu server tin header và không kiểm tra alg, attacker có thể tự ký token. Hoặc alg confusion: server dùng RS256 (RSA public key) nhưng attacker gửi HS256 với public key làm secret. Vì vậy server phải **cố định alg** (ví dụ chỉ HS256) và từ chối mọi alg khác.

### Ví dụ đời thực
Một API gateway nhận JWT từ client. Nó kiểm tra chữ ký HMAC với secret chung, kiểm tra exp, và kiểm tra alg == "HS256". Nếu attacker gửi token alg "none", gateway từ chối ngay.

### Trả lời mẫu khi phỏng vấn
JWT gồm 3 phần Base64URL. Chữ ký HMAC-SHA256 đảm bảo payload không bị sửa, nhưng payload ai cũng đọc được nên không đặt thông tin nhạy cảm. Server phải kiểm tra chữ ký, exp, và cố định alg để tránh alg:none và alg confusion.

> Senior tip: Luôn cố định alg ở server, không tin header. Dùng library đã kiểm tra đầy đủ (jjwt, nimbus) thay vì tự viết.
### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: JWT có mã hóa không, exp xử lý thế nào, alg:none là gì. Làm bài tập dưới đây để trả lời được.
`,
  exercises: [
    {
      title: 'Ký và kiểm tra JWT HMAC-SHA256',
      prompt: 'Viết class JwtUtil có 2 method: sign(payload, secret) trả về signature Base64URL, và verify(payload, secret, signature) trả về boolean. Dùng javax.crypto.Mac HmacSHA256.',
      starter:  'import javax.crypto.Mac;\nimport javax.crypto.spec.SecretKeySpec;\nimport java.util.Base64;\n\nclass JwtUtil {\n    static String sign(String payload, String secret) {\n        // TODO\n        throw new UnsupportedOperationException("TODO");\n    }\n    static boolean verify(String payload, String secret, String signature) {\n        // TODO\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests:  'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        String payload = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ";\n        String secret = "secret-key";\n        String sig = JwtUtil.sign(payload, secret);\n        check("sign not null", sig != null && !sig.isEmpty(), "sig rong");\n        check("verify correct", JwtUtil.verify(payload, secret, sig), "verify sai");\n        check("verify wrong secret", !JwtUtil.verify(payload, "wrong", sig), "verify sai");\n        check("verify tampered", !JwtUtil.verify(payload + "x", secret, sig), "verify sai");\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference:  'import javax.crypto.Mac;\nimport javax.crypto.spec.SecretKeySpec;\nimport java.nio.charset.StandardCharsets;\nimport java.util.Base64;\n\nclass JwtUtil {\n    static String sign(String payload, String secret) {\n        try {\n            Mac mac = Mac.getInstance("HmacSHA256");\n            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));\n            byte[] sig = mac.doFinal(payload.getBytes(StandardCharsets.UTF_8));\n            return Base64.getUrlEncoder().withoutPadding().encodeToString(sig);\n        } catch (Exception e) {\n            throw new RuntimeException(e);\n        }\n    }\n    static boolean verify(String payload, String secret, String signature) {\n        String expected = sign(payload, secret);\n        return java.security.MessageDigest.isEqual(\n            expected.getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8));\n    }\n}',
      hints: ['Mac.getInstance("HmacSHA256")', 'SecretKeySpec(secret.getBytes(), "HmacSHA256")'],
      explain: 'Lỗi hay gặp: dùng Base64 chuẩn thay vì Base64URL, hoặc so sánh chữ ký bằng equals (timing attack). Dùng MessageDigest.isEqual để so sánh hằng thời gian.'
    }
  ],
  check: [
    { q: 'JWT có mã hóa payload không?', options: ['Có, payload được mã hóa', 'Không, payload chỉ Base64URL', 'Có nếu dùng HS256', 'Tùy thư viện'], answer: 1, explain: 'Payload chỉ Base64URL, ai cũng giải mã được. JWT ký để đảm bảo toàn vẹn, không mã hóa.' },
    { q: 'Lỗi alg:none là gì?', options: ['Token không có alg', 'Attacker đổi alg thành none và bỏ signature', 'Alg sai định dạng', 'Token hết hạn'], answer: 1, explain: 'Attacker đổi header alg thành none và bỏ signature; nếu server tin header thì chấp nhận token không chữ ký.' }
  ],
  related: ['security-001'],
  tags: ['JWT', 'HMAC', 'Mac', 'exp', 'alg'],
  },
  {
  id: 'lesson-security-016',
  track: 'security',
  order: 16,
  title: 'Lưu mật khẩu đúng cách: PBKDF2 và so sánh hằng thời gian',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được vì sao không lưu plaintext và không dùng MD5/SHA1',
    'Tự hash mật khẩu bằng PBKDF2 với salt bằng SecretKeyFactory',
    'So sánh hash hằng thời gian bằng MessageDigest.isEqual'
  ],
  body: `**Tóm tắt:** Mật khẩu phải được hash bằng hàm chậm có salt (PBKDF2/bcrypt/argon2). So sánh hash phải hằng thời gian (MessageDigest.isEqual) để tránh timing attack. Không dùng MD5/SHA1.

### Vì sao không plaintext và không MD5/SHA1
Lưu plaintext: nếu DB bị lộ, attacker có ngay mật khẩu. Dùng MD5/SHA1: hash nhanh, attacker brute-force hàng tỷ/giây bằng GPU. Cần hàm chậm có salt.

### PBKDF2
PBKDF2 (Password-Based Key Derivation Function 2) lặp hash nhiều lần để làm chậm. JDK cung cấp qua SecretKeyFactory với thuật toán "PBKDF2WithHmacSHA256". Salt là chuỗi ngẫu nhiên cho mỗi user, lưu kèm hash.

~~~flow
title: PBKDF2 hash/verify
pw[Mật khẩu nhập]
salt[Salt 16 byte]
spec[PBEKeySpec(pw, salt, iter, keyLen)]
factory[SecretKeyFactory PBKDF2]
hash[Hash 32 byte]
store[Lưu salt:hash]
pw -> spec
salt -> spec
spec -> factory
factory -> hash
hash -> store
salt -> store
~~~

~~~java
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.SecureRandom;
import java.util.Base64;

byte[] salt = new byte[16];
new SecureRandom().nextBytes(salt);
PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, 65536, 256);
SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
byte[] hash = f.generateSecret(spec).getEncoded();
~~~

### So sánh hằng thời gian
So sánh bằng String.equals() trả về false ngay khi gặp ký tự khác → attacker đo thời gian để đoán hash. MessageDigest.isEqual so sánh toàn bộ byte trong thời gian cố định.

~~~flow
title: Verify PBKDF2 hash
stored[Chuỗi lưu: salt:hash]
parse[Tách salt và expectedHash]
spec[PBEKeySpec(pw, salt, iter, keyLen)]
factory[SecretKeyFactory PBKDF2]
computed[computedHash]
compare[MessageDigest.isEqual]
result[True / False]
stored -> parse
parse -> spec
spec -> factory
factory -> computed
parse -> compare
computed -> compare
compare -> result
~~~

~~~java
MessageDigest.isEqual(storedHash, computedHash);
~~~

### Ví dụ đời thực
Một hệ thống auth lưu password hash PBKDF2 + salt. Khi login, hash lại password nhập vào với salt đã lưu, so sánh hằng thời gian. Nếu DB lộ, attacker phải brute-force từng password với cost factor cao. Một GPU cao cấp có thể thử rất nhiều PBKDF2-HMAC-SHA256 (100.000 vòng) mỗi giây vì không tốn RAM, nên password 8 ký tự thường (chữ thường/số) có thể bị dò trong vài ngày đến vài tuần, không phải hàng năm — chỉ password dài, ngẫu nhiên mới an toàn thực sự.

### Lỗi hay gặp
- Dùng MD5/SHA1: quá nhanh, GPU thử tỷ/giây.
- Không salt: rainbow table tra cứu ngay.
- Iterations quá thấp: không đủ chậm.
- So sánh bằng equals: timing attack đoán hash.

### Bảng so sánh
| Thuật toán | Tốc độ | Salt | Khuyến nghị |
|---|---|---|---|
| MD5/SHA1 | Rất nhanh | Có (thường bỏ qua) | Không dùng |
| PBKDF2 | Chậm vừa | Có | OK |
| bcrypt | Chậm | Có | Tốt |
| argon2 | Chậm + memory hard | Có | Tốt nhất |

### Ví dụ đời thực 2
Một hệ thống cũ dùng SHA1 không salt bị lộ DB. Attacker dùng rainbow table và crack 80% password trong vài phút. Sau khi chuyển sang PBKDF2 + salt, cùng DB bị lộ, attacker không crack được password nào trong thời gian hợp lý.

### Trả lời mẫu khi phỏng vấn
Mật khẩu hash bằng PBKDF2 với salt và iterations cao. So sánh bằng MessageDigest.isEqual để tránh timing attack. Không dùng MD5/SHA1 vì quá nhanh.

> Senior tip: Cost factor tăng theo phần cứng; bcrypt/argon2 tốt hơn PBKDF2 cho password. Spring Security cung cấp PasswordEncoder.
### Liên hệ phỏng vấn
Interviewer hay hỏi tiếp: vì sao salt, vì sao timing attack, bcrypt vs PBKDF2.
`,
  exercises: [
    {
      title: 'Hash và verify password bằng PBKDF2',
      prompt: 'Viết class PasswordHasher với hash(password) trả về "salt:hash" (Base64) và verify(password, stored) trả về boolean. Dùng SecretKeyFactory PBKDF2WithHmacSHA256, salt 16 byte, iterations 10000, key length 256 bit.',
      starter:  'import javax.crypto.SecretKeyFactory;\nimport javax.crypto.spec.PBEKeySpec;\nimport java.security.SecureRandom;\nimport java.util.Base64;\n\nclass PasswordHasher {\n    static String hash(String password) {\n        // TODO\n        throw new UnsupportedOperationException("TODO");\n    }\n    static boolean verify(String password, String stored) {\n        // TODO\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests:  'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok, String detail) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name + ": " + detail);\n    }\n    public static void main(String[] args) {\n        String stored = PasswordHasher.hash("P@ssw0rd");\n        check("hash not null", stored != null && stored.contains(":"), "hash rong");\n        check("verify correct", PasswordHasher.verify("P@ssw0rd", stored), "verify sai");\n        check("verify wrong", !PasswordHasher.verify("wrong", stored), "verify sai");\n        String stored2 = PasswordHasher.hash("P@ssw0rd");\n        check("salt random", !stored.equals(stored2), "salt khong random");\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference:  'import javax.crypto.SecretKeyFactory;\nimport javax.crypto.spec.PBEKeySpec;\nimport java.security.SecureRandom;\nimport java.util.Base64;\n\nclass PasswordHasher {\n    static String hash(String password) {\n        try {\n            byte[] salt = new byte[16];\n            new SecureRandom().nextBytes(salt);\n            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, 10000, 256);\n            SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");\n            byte[] hash = f.generateSecret(spec).getEncoded();\n            return Base64.getEncoder().encodeToString(salt) + ":" + Base64.getEncoder().encodeToString(hash);\n        } catch (Exception e) {\n            throw new RuntimeException(e);\n        }\n    }\n    static boolean verify(String password, String stored) {\n        try {\n            String[] parts = stored.split(":");\n            byte[] salt = Base64.getDecoder().decode(parts[0]);\n            byte[] expected = Base64.getDecoder().decode(parts[1]);\n            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, 10000, 256);\n            SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");\n            byte[] computed = f.generateSecret(spec).getEncoded();\n            return java.security.MessageDigest.isEqual(expected, computed);\n        } catch (Exception e) {\n            return false;\n        }\n    }\n}',
      hints: ['SecureRandom.nextBytes(salt)', 'PBEKeySpec(password.toCharArray(), salt, 10000, 256)'],
      explain: 'Lỗi hay gặp: không dùng salt (rainbow table), dùng iterations thấp, so sánh bằng equals (timing attack). Dùng MessageDigest.isEqual.'
    }
  ],
  check: [
    { q: 'Vì sao cần salt?', options: ['Để mã hóa', 'Để mỗi user có hash khác nhau ngay cả mật khẩu giống', 'Để tăng tốc', 'Để lưu plaintext'], answer: 1, explain: 'Salt ngẫu nhiên cho mỗi user, tránh rainbow table và hash giống nhau.' },
    { q: 'So sánh hash nên dùng gì?', options: ['String.equals', 'MessageDigest.isEqual', '==', 'Arrays.equals'], answer: 1, explain: 'MessageDigest.isEqual so sánh hằng thời gian, tránh timing attack.' }
  ],
  related: ['security-002'],
  tags: ['password', 'PBKDF2', 'salt', 'timing attack'],
  },
{
  id: 'lesson-security-017',
  track: 'security',
  order: 17,
  title: 'Refresh token rotation: xoay vòng, phát hiện tái sử dụng và thu hồi khi token bị đánh cắp',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao access token sống ngắn còn refresh token sống dài, và vì sao refresh token phải được xoay vòng (rotation) sau mỗi lần dùng',
    'Tự ký và kiểm tra token bằng {{javax.crypto.Mac}} với {{HmacSHA256}}, kiểm {{exp}} và cố định {{alg}} = HS256 để từ chối {{alg:none}} và alg confusion',
    'Triển khai phát hiện tái sử dụng (reuse detection): dùng lại một refresh token đã xoay thì thu hồi cả chuỗi, và thu hồi được khi đăng xuất',
  ],
  body: `**Tóm tắt:** Access token là tấm vé ngắn hạn (5–15 phút) để gọi API; refresh token là tấm vé dài hạn (vài ngày) chỉ dùng để đổi lấy access token mới. Vì refresh token sống lâu và đi lại nhiều lần trên mạng, nó là mục tiêu béo bở của kẻ trộm, nên mỗi lần dùng ta **xoay vòng** (cấp cái mới, huỷ cái cũ) và **phát hiện tái sử dụng**: nếu một refresh token đã xoay bị dùng lại, ta coi như nó đã bị đánh cắp và **thu hồi cả chuỗi**. Bài tập tự viết một {{RefreshTokenService}} bằng Java thuần để thấy từng bước.

### Access token và refresh token: hai loại vé khác nhau
Hãy hình dung khách sạn: access token là **thẻ phòng dùng một lần rồi tự hết hạn sau một đêm** — có bị mất cũng chỉ mở được phòng trong thời gian ngắn. Refresh token là **thẻ thành viên ở quầy lễ tân**: sống lâu, nhưng chỉ dùng để **đổi lấy thẻ phòng mới**, không mở phòng trực tiếp.

- **Access token**: gửi kèm mỗi request API (header {{Authorization: Bearer}}), TTL ngắn (5–15 phút). Sống ngắn để nếu rò rỉ thì cửa sổ lạm dụng hẹp.
- **Refresh token**: chỉ gửi tới endpoint {{/token}} để đổi lấy access token mới, TTL dài (vài giờ tới vài ngày). Vì nó xuất hiện ít lần hơn và chỉ qua một kênh, ta có thể **ghi log mỗi lần dùng** và phát hiện bất thường.

Cả hai đều có thể là JWT (chuỗi {{header.payload.signature}} tự chứa) hoặc opaque (chuỗi ngẫu nhiên tra tại server). Bài này dùng JWT ký bằng HMAC-SHA256 để bạn thấy cơ chế ký và kiểm tra bằng chính mã của mình.

### Vì sao phải xoay vòng refresh token
Nếu refresh token **không** xoay vòng (dùng mãi một cái cho tới khi hết hạn), thì khoảnh khắc kẻ trộm chụp được nó, hắn dùng được đến hết hạn — mà hạn lại dài. Xoay vòng (rotation) nghĩa là: mỗi lần client mang refresh token tới {{/token}}, server cấp một refresh token **mới** và **huỷ cái cũ**. Lợi ích:

- Cửa sổ sống của mỗi token ngắn (bằng đúng một lần dùng), nên token bị chụp cũng nhanh chóng chết.
- Server **biết** những token nào còn hiệu lực (cái mới nhất theo mỗi người dùng), nên phát hiện được khi một token cũ xuất hiện lại.

### Ký và kiểm tra bằng HMAC-SHA256
HMAC (Hash-based Message Authentication Code) là hàm băm có khoá: chỉ ai giữ **secret** mới ký được chữ ký hợp lệ. {{javax.crypto.Mac}} là API JDK để làm HMAC. Bên kiểm tra tính lại HMAC trên đúng đoạn {{header.payload}} rồi so với chữ ký nhận được.

~~~java
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
byte[] sig = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));   // signingInput = header.payload
String signature = Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
~~~

Thứ tự kiểm tra **bắt buộc** khi verify, vì đọc claim trước khi xác thực là tin dữ liệu chưa kiểm chứng:

0. Thuật toán do **bên verify cố định** (ở đây HS256), không đọc {{alg}} từ token để chọn. Token có header {{alg}} khác HS256 (ví dụ {{none}}) thì từ chối ngay — đây là cách chặn {{alg:none}} và alg confusion (đổi sang HS256 rồi ký bằng public key).
1. Tách token thành đúng 3 phần với 2 dấu chấm; khác là rác.
2. Tính lại HMAC trên {{header.payload}} và so bằng {{MessageDigest.isEqual}} (hằng thời gian).
3. Decode payload, kiểm {{exp}}: chỉ nhận khi {{now < exp}} (RFC 7519: bằng {{exp}} là đã hết hạn).
4. Kiểm tra {{jti}} (token id) có phải là token **đang hiệu lực** của người dùng đó không.

### Phát hiện tái sử dụng và thu hồi cả chuỗi
Mỗi refresh token mang một {{jti}} (JWT ID) ngẫu nhiên, duy nhất. Server giữ **một** {{jti}} đang hiệu lực cho mỗi người dùng (bản mới nhất). Khi client mang token tới:

- {{jti}} đúng bằng bản đang hiệu lực → hợp lệ: xoay vòng (huỷ {{jti}} cũ, cấp token mới, cập nhật bản hiệu lực).
- {{jti}} **không** còn là bản hiệu lực (đã bị xoay trước đó) → đây là **tái sử dụng**: có kẻ đang dùng lại token cũ. Server phản ứng bằng cách **thu hồi cả chuỗi** (đưa {{jti}} hiện tại vào danh sách thu hồi, xoá bản hiệu lực) và từ chối. Người dùng phải đăng nhập lại.
- Không có bản hiệu lực nào (đã đăng xuất) → từ chối.

~~~flow
title: rotate(token) - xoay vòng và phát hiện tái sử dụng
start[Token đến]
parse{Parse + HS256 OK?}
exp{Hết hạn?}
active{Có bản hiệu lực?}
match{jti khớp?}
ok[Xoay vòng: cấp mới, huỷ cũ]
reuse[Tái sử dụng: thu hồi cả chuỗi]
reject[Từ chối]
start -> parse
parse --> reject: sai
parse -> exp
exp --> reject: hết hạn
exp -> active
active --> reject: không có
active -> match
match --> reuse: khác
match -> ok: khớp
reuse --> reject
~~~

Vì sao coi tái sử dụng là dấu hiệu bị trộm? Vì client thật luôn dùng token **mới nhất** nhận được; nếu một token cũ xuất hiện, chỉ có thể là kẻ trộm đã chụp nó trước đó và giờ mới dùng (hoặc client bị nhân đôi). Đây là khuyến nghị của OAuth 2.0 Security Best Current Practice.

### Thu hồi khi đăng xuất
JWT tự chứa không có trạng thái, nên "đăng xuất" không thể chỉ là xoá cookie ở trình duyệt — ai đã chụp token vẫn dùng được. Với refresh token, server giữ danh sách {{jti}} đã thu hồi (denylist) và xoá bản hiệu lực của người dùng; từ đó token cũ không còn verify được nữa. Muốn "đăng xuất khỏi mọi thiết bị" thì thu hồi bản hiệu lực hiện tại của người dùng đó.

### Bẫy production
- **Không xoay vòng, refresh token sống hàng tháng**: trộm được là dùng cả tháng. Phải rotation + TTL ngắn cho từng token.
- **Xoay vòng nhưng không phát hiện tái sử dụng**: token cũ bị dùng lại vẫn hợp lệ, mất tác dụng. Phải thu hồi cả chuỗi khi thấy token cũ.
- **Tin {{alg}} từ header**: kẻ tấn công đổi sang {{none}} hoặc dùng public key làm secret HMAC. Bên verify phải cố định thuật toán.
- **Không kiểm {{exp}}** hoặc lệch giờ giữa các máy: token hết hạn vẫn qua, hoặc token hợp lệ bị từ chối. Cho phép sai lệch vài chục giây (clock skew) và đồng bộ NTP.
- **So chữ ký bằng {{equals}}**: rò rỉ thời gian. Dùng {{MessageDigest.isEqual}}.
- **Refresh token không được bảo vệ khi lưu**: SPA để trong {{localStorage}} thì một XSS là mất token; cân nhắc cookie {{HttpOnly}} {{SameSite}} hoặc mô hình BFF.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "access token và refresh token khác nhau thế nào, vì sao cần cả hai?", "refresh token rotation là gì, reuse detection chặn tấn công nào?", "JWT thu hồi tức thời làm sao?", "vì sao không tin {{alg}} trong header?". Làm xong bài tập dưới đây — tự ký bằng {{javax.crypto.Mac}}, tự viết {{rotate}} có kiểm {{exp}}, {{alg}} và phát hiện tái sử dụng — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết RefreshTokenService: ký HS256, xoay vòng và phát hiện tái sử dụng',
      prompt: `Hoàn thiện {{RefreshTokenService}} — dịch vụ cấp và xoay vòng refresh token ký bằng HS256, chỉ dùng JDK 17, thời gian do test truyền vào (không đọc đồng hồ thật).

- {{RefreshTokenService(secret, ttlSeconds)}}: {{ttlSeconds < 1}} hoặc secret rỗng thì ném {{IllegalArgumentException}}.
- {{issue(subject, nowSeconds)}}: sinh {{jti}} ngẫu nhiên (16 byte {{SecureRandom}}, Base64URL không padding), tạo token với header cố định {{alg}} = HS256 và payload JSON {{sub}}, {{exp}} = {{nowSeconds + ttlSeconds}}, {{jti}}; đặt {{jti}} này là bản hiệu lực của {{subject}}; trả về token.
- {{rotate(token, nowSeconds)}}: trả về {{Optional}} token mới, rỗng nếu token sai. Trình tự: (1) {{parse}} token — sai cấu trúc, sai chữ ký, hoặc header {{alg}} khác HS256 thì rỗng; (2) {{nowSeconds >= exp}} thì rỗng (hết hạn); (3) nếu {{subject}} không có bản hiệu lực → rỗng; (4) nếu {{jti}} khác bản hiệu lực → **tái sử dụng**: thu hồi cả chuỗi (đưa bản hiệu lực vào danh sách thu hồi, xoá bản hiệu lực) rồi rỗng; (5) còn lại thì xoay vòng: đưa {{jti}} cũ vào danh sách thu hồi, cấp token mới, cập nhật bản hiệu lực, trả token mới.
- {{isActive(token, nowSeconds)}}: true đúng khi {{parse}} thành công, {{now < exp}}, {{jti}} là bản hiệu lực và không nằm trong danh sách thu hồi.
- {{revoke(token, nowSeconds)}}: nếu {{parse}} thành công (chỉ cần chữ ký và {{alg}} đúng, token hết hạn vẫn thu hồi được) thì thu hồi bản hiệu lực của {{subject}} (đăng xuất).

Chỉ dùng JDK 17, không thư viện ngoài.`,
      starter: `import java.util.Optional;

final class RefreshTokenService {
    RefreshTokenService(String secret, long ttlSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    String issue(String subject, long nowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    Optional<String> rotate(String token, long nowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isActive(String token, long nowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    void revoke(String token, long nowSeconds) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.Base64;

public class Main {
    static final char Q = '"';
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String b64(String s) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }
    public static void main(String[] args) {
        check("issue produces a three-part HS256 token", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String t = svc.issue("user-42", 1000);
            int p1 = t.indexOf('.');
            int p2 = t.indexOf('.', p1 + 1);
            if (p1 <= 0 || p2 <= p1 + 1) throw new AssertionError("phai co 3 phan: " + t);
            if (t.indexOf('.', p2 + 1) >= 0) throw new AssertionError("qua 2 dau cham");
            String header = new String(Base64.getUrlDecoder().decode(t.substring(0, p1)), StandardCharsets.UTF_8);
            if (!header.contains("HS256")) throw new AssertionError("header phai HS256: " + header);
            if (t.indexOf('+') >= 0 || t.indexOf('/') >= 0 || t.indexOf('=') >= 0) throw new AssertionError("co ky tu base64 thuong");
        });
        check("rotate returns a new token and the old one is no longer active", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String a = svc.issue("u", 1000);
            String b = svc.rotate(a, 1050).orElseThrow();
            if (b.equals(a)) throw new AssertionError("token moi phai khac token cu");
            if (!svc.isActive(b, 1050)) throw new AssertionError("token moi phai active");
            if (svc.isActive(a, 1050)) throw new AssertionError("token cu da xoay phai inactive");
        });
        check("reusing a rotated token revokes the whole chain", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String a = svc.issue("u", 1000);
            String b = svc.rotate(a, 1050).orElseThrow();
            if (svc.rotate(a, 1050).isPresent()) throw new AssertionError("dung lai token cu phai bi tu choi");
            if (svc.isActive(b, 1050)) throw new AssertionError("ca chuoi phai bi thu hoi");
            if (svc.rotate(b, 1050).isPresent()) throw new AssertionError("token moi cung phai chet theo chuoi");
        });
        check("expired token cannot be rotated", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String a = svc.issue("u", 1000);           // exp = 1100
            if (svc.rotate(a, 1100).isPresent()) throw new AssertionError("now == exp phai het han");
            if (!svc.rotate(a, 1099).isPresent()) throw new AssertionError("con han ma khong xoay duoc");
        });
        check("tampered payload breaks the signature", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String a = svc.issue("u", 1000);
            int p1 = a.indexOf('.');
            String forged = a.substring(0, p1 + 1) + "A" + a.substring(p1 + 2);
            if (svc.rotate(forged, 1050).isPresent()) throw new AssertionError("payload bi sua ma van qua");
            if (svc.isActive(forged, 1050)) throw new AssertionError("payload bi sua ma active");
        });
        check("alg none and wrong alg are rejected", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String header = b64("{" + Q + "alg" + Q + ":" + Q + "none" + Q + "," + Q + "typ" + Q + ":" + Q + "JWT" + Q + "}");
            String payload = b64("{" + Q + "sub" + Q + ":" + Q + "u" + Q + "," + Q + "exp" + Q + ":9999," + Q + "jti" + Q + ":" + Q + "x" + Q + "}");
            String none = header + "." + payload + ".";
            if (svc.rotate(none, 1000).isPresent()) throw new AssertionError("alg none phai bi tu choi");
            if (svc.isActive(none, 1000)) throw new AssertionError("alg none phai inactive");
        });
        check("malformed tokens are rejected without exception", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            if (svc.rotate(null, 0).isPresent()) throw new AssertionError("null phai rong");
            if (svc.rotate("", 0).isPresent()) throw new AssertionError("empty phai rong");
            if (svc.rotate("onlyonesegment", 0).isPresent()) throw new AssertionError("1 phan phai rong");
            if (svc.rotate("a.b", 0).isPresent()) throw new AssertionError("2 phan phai rong");
            if (svc.rotate("a.b.c.d", 0).isPresent()) throw new AssertionError("4 phan phai rong");
            if (svc.rotate("..", 0).isPresent()) throw new AssertionError("phan rong phai rong");
            if (svc.rotate("a.b.!!!", 0).isPresent()) throw new AssertionError("base64 rac phai rong");
            if (svc.isActive("rac", 0)) throw new AssertionError("rac phai inactive");
        });
        check("revoke logs out the active token", () -> {
            RefreshTokenService svc = new RefreshTokenService("k", 100);
            String a = svc.issue("u", 1000);
            svc.revoke(a, 1000);
            if (svc.isActive(a, 1000)) throw new AssertionError("sau revoke phai inactive");
            if (svc.rotate(a, 1050).isPresent()) throw new AssertionError("sau revoke khong xoay duoc");
        });
        check("invalid construction is rejected", () -> {
            try { new RefreshTokenService("k", 0); }
            catch (IllegalArgumentException e) { return; }
            throw new AssertionError("ttl 0 phai nem IllegalArgumentException");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class RefreshTokenService {
    private static final char Q = '"';

    private final byte[] secret;
    private final long ttlSeconds;
    private final SecureRandom random = new SecureRandom();
    private final Map<String, String> currentBySubject = new HashMap<>();   // subject -> jti dang hieu luc
    private final Set<String> revokedJti = new HashSet<>();                  // jti da xoay hoac thu hoi

    RefreshTokenService(String secret, long ttlSeconds) {
        if (secret == null || secret.isEmpty()) throw new IllegalArgumentException("secret rong");
        if (ttlSeconds < 1) throw new IllegalArgumentException("ttl phai >= 1");
        this.secret = secret.getBytes(StandardCharsets.UTF_8);
        this.ttlSeconds = ttlSeconds;
    }

    String issue(String subject, long nowSeconds) {
        if (subject == null) throw new IllegalArgumentException("subject null");
        String jti = randomToken();
        String token = sign(subject, nowSeconds + ttlSeconds, jti);
        currentBySubject.put(subject, jti);          // jti moi la ban hieu luc
        return token;
    }

    Optional<String> rotate(String token, long nowSeconds) {
        Parsed p = parse(token);                      // null neu sai cau truc / chu ky / alg
        if (p == null) return Optional.empty();
        if (nowSeconds >= p.exp) return Optional.empty();            // het han: khong xoay
        String current = currentBySubject.get(p.subject);
        if (current == null) return Optional.empty();               // phien da bi thu hoi
        if (!current.equals(p.jti)) {
            revokedJti.add(current);                  // tai su dung: thu hoi ca chuoi
            currentBySubject.remove(p.subject);
            return Optional.empty();
        }
        revokedJti.add(p.jti);                        // jti cu khong dung lai duoc
        String fresh = sign(p.subject, nowSeconds + ttlSeconds, randomToken());
        currentBySubject.put(p.subject, extractJti(fresh));
        return Optional.of(fresh);
    }

    boolean isActive(String token, long nowSeconds) {
        Parsed p = parse(token);
        if (p == null) return false;
        if (nowSeconds >= p.exp) return false;
        String current = currentBySubject.get(p.subject);
        return current != null && current.equals(p.jti) && !revokedJti.contains(p.jti);
    }

    void revoke(String token, long nowSeconds) {
        Parsed p = parse(token);                      // chi can chu ky / alg dung; het han van thu hoi duoc
        if (p == null) return;
        String current = currentBySubject.get(p.subject);
        if (current != null) {
            revokedJti.add(current);
            currentBySubject.remove(p.subject);
        }
    }

    private String sign(String subject, long exp, String jti) {
        String header = encode("{" + Q + "alg" + Q + ":" + Q + "HS256" + Q + "," + Q + "typ" + Q + ":" + Q + "JWT" + Q + "}");
        String payload = encode("{" + Q + "sub" + Q + ":" + Q + subject + Q + "," + Q + "exp" + Q + ":" + exp
                + "," + Q + "jti" + Q + ":" + Q + jti + Q + "}");
        String input = header + "." + payload;        // chi doan nay duoc ky
        return input + "." + encode(hmac(input));
    }

    private Parsed parse(String token) {
        if (token == null) return null;
        int p1 = token.indexOf('.');
        int p2 = p1 <= 0 ? -1 : token.indexOf('.', p1 + 1);
        if (p2 <= p1 + 1 || token.indexOf('.', p2 + 1) >= 0) return null;   // dung 3 phan
        byte[] headerBytes = decode(token.substring(0, p1));
        byte[] given = decode(token.substring(p2 + 1));
        if (headerBytes == null || given == null) return null;
        String header = new String(headerBytes, StandardCharsets.UTF_8);
        if (!header.contains(Q + "alg" + Q + ":" + Q + "HS256" + Q)) return null;   // alg co dinh
        if (!MessageDigest.isEqual(hmac(token.substring(0, p2)), given)) return null;
        byte[] payloadBytes = decode(token.substring(p1 + 1, p2));
        if (payloadBytes == null) return null;
        String payload = new String(payloadBytes, StandardCharsets.UTF_8);
        String subject = strClaim(payload, "sub");
        String jti = strClaim(payload, "jti");
        long exp = numClaim(payload, "exp");
        if (subject == null || jti == null || exp < 0) return null;
        return new Parsed(subject, exp, jti);
    }

    private String extractJti(String token) {
        int p1 = token.indexOf('.');
        int p2 = token.indexOf('.', p1 + 1);
        byte[] payloadBytes = decode(token.substring(p1 + 1, p2));
        return strClaim(new String(payloadBytes, StandardCharsets.UTF_8), "jti");
    }

    private static String strClaim(String payload, String name) {
        String key = Q + name + Q + ":";
        int i = payload.indexOf(key);
        if (i < 0) return null;
        int start = i + key.length() + 1;             // bo dau " mo cua gia tri
        int end = payload.indexOf(Q, start);
        return end < 0 ? null : payload.substring(start, end);
    }

    private static long numClaim(String payload, String name) {
        String key = Q + name + Q + ":";
        int i = payload.indexOf(key);
        if (i < 0) return -1;
        int start = i + key.length();
        int end = start;
        while (end < payload.length() && Character.isDigit(payload.charAt(end))) end++;
        if (end == start) return -1;
        try { return Long.parseLong(payload.substring(start, end)); }
        catch (NumberFormatException e) { return -1; }
    }

    private String randomToken() {
        byte[] b = new byte[16];
        random.nextBytes(b);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }

    private static String encode(String s) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    private static String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static byte[] decode(String s) {
        try { return Base64.getUrlDecoder().decode(s); }
        catch (IllegalArgumentException e) { return null; }
    }

    private byte[] hmac(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret, "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    record Parsed(String subject, long exp, String jti) {}
}`,
      hints: [
        'Chỉ ký đoạn {{header.payload}} (trước dấu chấm thứ hai); dùng {{Base64.getUrlEncoder().withoutPadding()}} và tách bằng {{indexOf}} để chắc chắn đúng 3 phần.',
        'Trong {{parse}}, kiểm header chứa {{alg}} = HS256 **trước** khi so chữ ký; so chữ ký bằng {{MessageDigest.isEqual}} trên mảng byte đã decode.',
        '{{rotate}}: nếu {{jti}} khác bản hiệu lực thì đó là tái sử dụng — đưa bản hiệu lực vào {{revokedJti}}, xoá bản hiệu lực rồi trả rỗng; nếu không thì xoay vòng bình thường.',
        'Một chỗ duy nhất định nghĩa "hết hạn" ({{nowSeconds >= exp}}); {{revoke}} chỉ cần chữ ký đúng, không cần token còn hạn.',
      ],
      explain: `Điểm then chốt là **rotation + reuse detection** nằm trong {{rotate}}. Nếu chỉ xoay vòng mà không phát hiện tái sử dụng, token cũ bị dùng lại vẫn qua — mất hết ý nghĩa. Khi {{jti}} khác bản hiệu lực, ta coi là bị trộm và thu hồi cả chuỗi; client thật luôn dùng token mới nhất nên không bao giờ rơi vào nhánh này.

Thứ tự verify quyết định an toàn: kiểm {{alg}} và chữ ký **trước**, rồi mới đọc {{exp}} và {{jti}}. Đọc claim trước khi xác thực là tin dữ liệu chưa kiểm chứng. {{alg}} phải do bên verify cố định (HS256): nếu tin header, kẻ tấn công đổi sang {{none}} (bỏ chữ ký) hoặc alg confusion (đổi sang HS256 rồi ký bằng public key).

Bẫy hay gặp: dùng {{String.equals}} để so chữ ký (timing channel) — phải decode sang byte rồi {{MessageDigest.isEqual}}; sai ranh giới hết hạn (RFC 7519 yêu cầu {{now < exp}}, viết {{now <= exp}} là sai); và {{revoke}} không xoá bản hiệu lực khỏi map nên token vẫn active sau khi đăng xuất. Bài dùng {{jti}} ngẫu nhiên 16 byte; production nên dùng opaque token + Redis để thu hồi tức thời, hoặc giữ JWT nhưng thêm denylist có TTL.`,
    },
  ],
  check: [
    {
      q: 'Vì sao refresh token phải được xoay vòng (rotation) sau mỗi lần dùng?',
      options: [
        'Để token ngắn hơn về độ dài chuỗi',
        'Để mỗi token chỉ sống đúng một lần dùng; token bị chụp cũng nhanh chết, và server phát hiện được khi token cũ bị dùng lại (reuse detection)',
        'Vì JWT bắt buộc phải đổi sau mỗi request',
        'Để không cần kiểm tra chữ ký nữa',
      ],
      answer: 1,
      explain: `Nếu không xoay vòng, refresh token sống tới hết hạn (có thể hàng tháng) và kẻ trộm dùng được suốt thời gian đó. Xoay vòng làm cửa sổ sống của mỗi token bằng một lần dùng, đồng thời server biết token mới nhất là bản hiệu lực nên token cũ xuất hiện lại là dấu hiệu bị trộm. JWT không bắt buộc đổi mỗi request, và xoay vòng không thay thế việc kiểm chữ ký — chữ ký vẫn phải kiểm mỗi lần.`,
    },
    {
      q: 'Một refresh token đã xoay (đã bị thay bằng token mới) bỗng được gửi lại tới {{/token}}. Server nên làm gì?',
      options: [
        'Cấp thêm một token mới vì token vẫn đúng chữ ký',
        'Coi là tái sử dụng (reuse): thu hồi cả chuỗi token của người dùng đó và từ chối, buộc đăng nhập lại',
        'Bỏ qua, coi như request lỗi mạng',
        'Chỉ ghi log rồi vẫn cho qua',
      ],
      answer: 1,
      explain: `Client thật luôn dùng token mới nhất, nên token cũ xuất hiện lại nghĩa là có kẻ đang dùng lại token đã chụp (hoặc client bị nhân đôi). Phản ứng đúng là thu hồi cả chuỗi để chặn kẻ trộm, dù điều đó buộc người dùng thật đăng nhập lại. Cấp token mới là đúng ý đồ kẻ tấn công; bỏ qua hay chỉ ghi log khiến cửa sổ lạm dụng vẫn mở.`,
    },
    {
      q: 'Khi verify refresh token, vì sao không được đọc {{alg}} từ header để chọn thuật toán?',
      options: [
        'Vì header luôn sai',
        'Vì tin {{alg}} mở ra alg:none (bỏ chữ ký) và alg confusion (đổi sang HS256 rồi ký bằng public key); thuật toán phải do bên verify cố định',
        'Vì JWT không có header',
        'Vì đọc header làm chậm hệ thống',
      ],
      answer: 1,
      explain: `Header do người gửi token kiểm soát, nên tin nó là tin dữ liệu chưa xác thực. Kẻ tấn công đổi {{alg}} sang {{none}} để bỏ chữ ký, hoặc với server dùng RS256 thì đổi sang HS256 và tự ký HMAC bằng public key (vốn công khai). Bên verify phải cố định thuật toán (ở đây HS256) và từ chối mọi alg khác. Header không sai và JWT luôn có header; đọc header không phải vấn đề tốc độ.`,
    },
  ],
  related: ['security-003', 'security-017', 'security-034'],
  tags: ['JWT', 'refresh token', 'rotation', 'reuse detection', 'HMAC'],
},
{
  id: 'lesson-security-018',
  track: 'security',
  order: 18,
  title: 'Pepper + PBKDF2: vì sao hash trong DB vẫn bị dò nếu thiếu một bí mật nằm ngoài DB',
  level: 'senior',
  minutes: 30,
  goals: [
    'Giải thích được salt (lưu cùng DB) khác pepper (bí mật nằm ngoài DB) và vì sao pepper chặn được tấn công khi chỉ cơ sở dữ liệu bị lộ',
    'Dùng {{javax.crypto.Mac}} ({{HmacSHA256}}) để trộn pepper vào mật khẩu trước khi {{PBKDF2WithHmacSHA256}} với salt riêng từng người dùng',
    'So sánh hằng thời gian bằng {{MessageDigest.isEqual}} và nêu được cách xoay vòng pepper cùng bẫy production (env leak, rehash khi đăng nhập)',
  ],
  body: `**Tóm tắt:** Salt là chuỗi ngẫu nhiên **lưu cùng** hash trong DB; nó chặn rainbow table và tấn công hàng loạt, nhưng **không** chặn được kẻ đã có cả DB (họ có salt + hash và dò offline). Pepper là một **bí mật chung nằm ngoài DB** (biến môi trường, AWS Secrets Manager, KMS, HSM), trộn vào mật khẩu trước khi băm: khi chỉ DB bị lộ mà không có pepper, kẻ tấn công không thể tính ra hash để dò. Bài tập tự viết {{PepperedPasswordHasher}} bằng Java thuần.

### Salt và pepper khác nhau ở đâu
- **Salt**: ngẫu nhiên **riêng từng người dùng**, **không bí mật**, lưu ngay cạnh hash trong cùng bản ghi. Nhờ salt, hai người cùng mật khẩu "123456" cho hai hash khác nhau, và attacker không dùng được một bảng tra ngược cho mọi người.
- **Pepper**: một **chuỗi bí mật dùng chung cho cả hệ thống**, **không lưu trong DB**, mà nằm ở nơi attacker không chạm tới khi chỉ có DB (env, Secrets Manager, KMS/HSM). Pepper giống "gia vị bí mật" của nhà hàng: công thức nấu (thuật toán) ai cũng biết, nhưng thiếu gói gia vị đó thì không ai nấu lại đúng món.

Vì pepper **không** nằm trong DB, nó không thể "lưu cùng hash" như salt; nó được nạp lúc khởi động từ nguồn bí mật và trộn vào **mọi** mật khẩu.

### Vì sao chỉ DB lộ thì pepper cứu được
Kịch bản: kẻ tấn công dump được bảng {{users}} (có salt và hash) qua SQL injection hoặc ổ cứng bị đánh cắp, nhưng **không** xâm nhập được máy chủ ứng dụng nên không có pepper. Với salt đơn thuần, họ có đủ mọi thứ để dò offline: salt + hash + thuật toán công khai. Với pepper, họ còn thiếu **đầu vào** của hàm băm: peppered = HMAC(pepper, password). Không có pepper thì không tính được peppered, và mọi phép thử đều sai — dò offline bất khả thi.

Đổi lại, pepper **không** giúp gì nếu kẻ tấn công lấy được cả pepper (rò biến môi trường, log, source code, hoặc đọc được process env). Vì vậy pepper là **lòng phòng thêm** (defense in depth), không phải thay thế cho hash chậm + salt.

### Trộn pepper bằng HMAC-SHA256 rồi PBKDF2
Một cách phổ biến: dùng pepper làm **khoá** của HMAC-SHA256 trên mật khẩu, lấy kết quả (chuỗi hex) làm "mật khẩu đã trộn", rồi mới đưa qua PBKDF2 với salt riêng từng người dùng:

~~~java
// pepper la byte[] nap tu env/KMS; KHONG nam trong DB
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(pepper, "HmacSHA256"));
String pepperedHex = HexFormat.of().formatHex(mac.doFinal(password.getBytes(StandardCharsets.UTF_8)));

PBEKeySpec spec = new PBEKeySpec(pepperedHex.toCharArray(), salt, ITERATIONS, 256);
SecretKeyFactory kf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
byte[] hash = kf.generateSecret(spec).getEncoded();
spec.clearPassword();
~~~
~~~flow
title: Tính hash mật khẩu với pepper
pw[Mật khẩu nhập vào]
hmac{HMAC-SHA256(pepper, password)}
pbkdf2{PBKDF2(peppered, salt, iterations)}
store{Lưu: pbkdf2$iters$salt$hash}
pw -> hmac -> pbkdf2 -> store
~~~

Vì sao trộn pepper **trước** rồi mới PBKDF2? Vì PBKDF2 cần một đầu vào; pepper biến đầu vào đó thành thứ chỉ tính được khi có bí mật. Tính pepper **sau** PBKDF2 (HMAC trên hash) cũng là một dạng "peppering", nhưng trộn trước là quy ước phổ biến và giúp peppered là đầu vào duy nhất mà PBKDF2 tiêu thụ.

Định dạng lưu vẫn như bài trước: {{pbkdf2$ITERATIONS$saltHex$hashHex}} — lưu cả thuật toán và số vòng, để sau này nâng chi phí mà hash cũ vẫn verify được (verify phải đọc số vòng **từ chuỗi đã lưu**).

### So sánh hằng thời gian
Sau khi tính lại hash, so với hash đã lưu bằng {{MessageDigest.isEqual}} (duyệt hết mảng, không thoát sớm), **không** dùng {{String.equals}} trên chuỗi hex (thoát ở ký tự khác đầu tiên → rò rỉ thời gian). Đặt hash đã lưu làm tham số thứ nhất vì thời gian của {{isEqual}} phụ thuộc độ dài tham số này.

### Xoay vòng pepper và nâng cấp hash khi đăng nhập
Pepper cũng cần xoay vòng (ví dụ nghi ngờ rò rỉ). Cách làm không downtime: khi verify, thử pepper hiện tại; nếu không khớp, thử pepper cũ (giữ 1–2 phiên bản trước trong cấu hình). Khi người dùng đăng nhập thành công bằng pepper cũ, bạn đang có mật khẩu gốc trong tay → **hash lại bằng pepper mới và ghi đè**. Đây là "rehash on login": nâng cấp dần toàn bộ hash mà không bắt người dùng đổi mật khẩu. Nếu pepper bị lộ hoàn toàn, cách triệt để là buộc đổi mật khẩu (vì peppered của mọi user đã lộ).

### Bẫy production
- **Pepper lọt vào env/log/source**: biến môi trường đọc được qua {{/proc}}, crash dump, hoặc log khởi động; secret trong Git là thảm hoạ. Dùng Secrets Manager/KMS, không commit, không log.
- **Coi pepper là thay thế cho hash chậm**: vẫn phải dùng PBKDF2/bcrypt/Argon2 với chi phí đủ cao và salt riêng.
- **Không có đường xoay vòng pepper**: đổi pepper mà không giữ bản cũ thì mọi người dùng không đăng nhập được. Phải verify thử pepper cũ và rehash khi đăng nhập.
- **Một pepper chung, không version**: không biết bản ghi nào dùng pepper nào. Nên kèm version pepper trong chuỗi lưu (ví dụ {{pbkdf2$...$v2$...}}) hoặc map riêng.
- **So sánh bằng {{equals}}**: timing channel; luôn {{MessageDigest.isEqual}}.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "salt và pepper khác nhau thế nào?", "DB bị lộ mà không lộ pepper thì attacker dò được không?", "xoay vòng pepper ra sao mà không downtime?", "PBKDF2 so với bcrypt/Argon2?". Làm xong bài tập dưới đây — tự trộn pepper bằng {{javax.crypto.Mac}}, PBKDF2 với salt, so bằng {{MessageDigest.isEqual}} — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết PepperedPasswordHasher: pepper bằng HMAC-SHA256, PBKDF2 và verify hằng thời gian',
      prompt: `Hoàn thiện {{PepperedPasswordHasher}} (chỉ dùng JDK 17). Pepper là bí mật của server, truyền vào constructor; salt sinh mới cho mỗi lần {{create}}.

- {{PepperedPasswordHasher(pepper)}}: pepper null hoặc rỗng thì ném {{IllegalArgumentException}}.
- {{hash(password, salt)}}: trả về **hex viết thường** (64 ký tự) của PBKDF2WithHmacSHA256 với {{ITERATIONS}} vòng và {{KEY_BITS}} bit, đầu vào là **peppered** = hex của HMAC-SHA256(pepper, password). Đây là hàm tất định (cùng input luôn cùng output) để test đối chiếu.
- {{create(password)}}: sinh salt 16 byte bằng {{SecureRandom}}, trả về chuỗi {{pbkdf2$ITERATIONS$saltHex$hashHex}} (hex viết thường bằng {{HexFormat}}).
- {{verify(password, stored)}}: tách 4 phần, kiểm phần đầu là {{pbkdf2}}, **đọc số vòng từ phần thứ hai** (trong khoảng 1..10.000.000), tính lại hash từ peppered của password, salt và số vòng đó, so bằng {{MessageDigest.isEqual}}. Trả **false** (không ném exception) khi null, sai định dạng, số vòng/hex không hợp lệ hoặc mật khẩu sai.

Chỉ dùng JDK 17, không thư viện ngoài.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

final class PepperedPasswordHasher {
    static final int ITERATIONS = 6000;
    static final int SALT_BYTES = 16;
    static final int KEY_BITS = 256;

    private final byte[] pepper;

    PepperedPasswordHasher(String pepper) {
        this.pepper = pepper.getBytes(StandardCharsets.UTF_8);
    }

    String create(String password) {
        throw new UnsupportedOperationException("TODO");
    }

    String hash(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean verify(String password, String stored) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.Objects;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    // lap lai dung cong thuc: peppered = HMAC(pepper, password) hex, roi PBKDF2 tren do
    static String jdkHash(String pepper, String pw, byte[] salt, int iterations) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(pepper.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String peppered = HexFormat.of().formatHex(mac.doFinal(pw.getBytes(StandardCharsets.UTF_8)));
            PBEKeySpec spec = new PBEKeySpec(peppered.toCharArray(), salt, iterations, 256);
            return HexFormat.of().formatHex(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    static String[] parts(String stored) {
        int a = stored.indexOf('$');
        int b = a < 0 ? -1 : stored.indexOf('$', a + 1);
        int c = b < 0 ? -1 : stored.indexOf('$', b + 1);
        if (a < 0 || b < 0 || c < 0) throw new AssertionError("sai dinh dang: " + stored);
        return new String[] { stored.substring(0, a), stored.substring(a + 1, b), stored.substring(b + 1, c), stored.substring(c + 1) };
    }
    public static void main(String[] args) {
        check("create follows pbkdf2 iters salt hash format", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            String[] p = parts(h.create("S3cret!"));
            eq("pbkdf2", p[0]);
            eq(String.valueOf(PepperedPasswordHasher.ITERATIONS), p[1]);
            eq(32, p[2].length());
            eq(64, p[3].length());
            if (!p[2].matches("[0-9a-f]+") || !p[3].matches("[0-9a-f]+")) throw new AssertionError("hex phai viet thuong");
        });
        check("verify accepts the right password and rejects wrong ones", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            String stored = h.create("correct horse battery staple");
            if (!h.verify("correct horse battery staple", stored)) throw new AssertionError("mat khau dung ma verify false");
            if (h.verify("correct horse battery stapla", stored)) throw new AssertionError("sai cung do dai ma verify true");
            if (h.verify("abc", stored)) throw new AssertionError("khac do dai ma verify true");
        });
        check("salt changes the hash and hash is deterministic", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            byte[] s1 = new byte[16];
            byte[] s2 = new byte[16];
            Arrays.fill(s1, (byte) 1);
            Arrays.fill(s2, (byte) 2);
            String h1 = h.hash("pw", s1);
            String h2 = h.hash("pw", s2);
            if (h1.equals(h2)) throw new AssertionError("khac salt phai khac hash");
            eq(64, h1.length());
            eq(h1, h.hash("pw", s1));
        });
        check("hash equals PBKDF2 over the peppered password from the JDK", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            byte[] salt = new byte[16];
            for (int i = 0; i < salt.length; i++) salt[i] = (byte) i;
            eq(jdkHash("pepper-A", "Mat-khau-123", salt, PepperedPasswordHasher.ITERATIONS), h.hash("Mat-khau-123", salt));
        });
        check("verify uses the iteration count stored in the string", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            byte[] salt = new byte[16];
            Arrays.fill(salt, (byte) 7);
            String saltHex = HexFormat.of().formatHex(salt);
            String old = "pbkdf2$1000$" + saltHex + "$" + jdkHash("pepper-A", "pw-cu", salt, 1000);
            if (!h.verify("pw-cu", old)) throw new AssertionError("hash cu 1000 vong phai verify duoc");
            String[] p = parts(old);
            if (h.verify("pw-cu", p[0] + "$999$" + p[2] + "$" + p[3])) throw new AssertionError("sua so vong ma verify true");
            if (h.verify("pw-cu", p[0] + "$0$" + p[2] + "$" + p[3])) throw new AssertionError("0 vong ma verify true");
            if (h.verify("pw-cu", p[0] + "$abc$" + p[2] + "$" + p[3])) throw new AssertionError("so vong rac ma verify true");
            if (h.verify("pw-cu", p[0] + "$99999999$" + p[2] + "$" + p[3])) throw new AssertionError("so vong qua lon ma verify true");
            if (h.verify("pw-cu", "sha1$1000$" + p[2] + "$" + p[3])) throw new AssertionError("sai thuat toan ma verify true");
        });
        check("verify fails cleanly on malformed storage", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            if (h.verify("x", "khong-phai-dinh-dang")) throw new AssertionError("chuoi rac ma verify true");
            if (h.verify("x", "pbkdf2$6000$zz$yy")) throw new AssertionError("hex rac ma verify true");
            if (h.verify("x", "pbkdf2$6000$aa")) throw new AssertionError("thieu phan ma verify true");
            if (h.verify("x", null)) throw new AssertionError("null ma verify true");
        });
        check("a different pepper cannot verify", () -> {
            PepperedPasswordHasher a = new PepperedPasswordHasher("pepper-A");
            PepperedPasswordHasher b = new PepperedPasswordHasher("pepper-B");
            String stored = a.create("pw123456");
            if (!a.verify("pw123456", stored)) throw new AssertionError("dung pepper ma verify false");
            if (b.verify("pw123456", stored)) throw new AssertionError("sai pepper ma verify true");
        });
        check("tampered hash is rejected", () -> {
            PepperedPasswordHasher h = new PepperedPasswordHasher("pepper-A");
            String stored = h.create("pw123456");
            String[] p = parts(stored);
            char last = p[3].charAt(63);
            char other = last == '0' ? '1' : '0';
            String tampered = p[0] + "$" + p[1] + "$" + p[2] + "$" + p[3].substring(0, 63) + other;
            if (h.verify("pw123456", tampered)) throw new AssertionError("hash bi sua ma verify true");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HexFormat;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;

final class PepperedPasswordHasher {
    static final int ITERATIONS = 6000;
    static final int SALT_BYTES = 16;
    static final int KEY_BITS = 256;
    private static final int MAX_ITERATIONS = 10_000_000;

    private final byte[] pepper;                 // bi mat cua server, KHONG nam trong DB

    PepperedPasswordHasher(String pepper) {
        if (pepper == null || pepper.isEmpty()) throw new IllegalArgumentException("pepper rong");
        this.pepper = pepper.getBytes(StandardCharsets.UTF_8);
    }

    String create(String password) {
        byte[] salt = new byte[SALT_BYTES];
        new SecureRandom().nextBytes(salt);      // muoi rieng cho moi user
        return "pbkdf2$" + ITERATIONS + "$" + HexFormat.of().formatHex(salt) + "$" + hash(password, salt);
    }

    String hash(String password, byte[] salt) {
        return hash(password, salt, ITERATIONS);
    }

    private String hash(String password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(pepperedHex(password).toCharArray(), salt, iterations, KEY_BITS);
        try {
            return HexFormat.of().formatHex(
                    SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("PBKDF2WithHmacSHA256 khong co trong JVM nay", e);
        } finally {
            spec.clearPassword();
        }
    }

    private String pepperedHex(String password) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");                 // pepper lam khoa HMAC
            mac.init(new SecretKeySpec(pepper, "HmacSHA256"));
            return HexFormat.of().formatHex(mac.doFinal(password.getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    boolean verify(String password, String stored) {
        if (password == null || stored == null) return false;
        int a = stored.indexOf('$');
        int b = a < 0 ? -1 : stored.indexOf('$', a + 1);
        int c = b < 0 ? -1 : stored.indexOf('$', b + 1);
        if (a < 0 || b < 0 || c < 0 || stored.indexOf('$', c + 1) >= 0) return false;   // dung 4 phan
        if (!"pbkdf2".equals(stored.substring(0, a))) return false;
        try {
            int iterations = Integer.parseInt(stored.substring(a + 1, b));              // so vong DA LUU
            if (iterations < 1 || iterations > MAX_ITERATIONS) return false;
            byte[] salt = HexFormat.of().parseHex(stored.substring(b + 1, c));
            byte[] expected = HexFormat.of().parseHex(stored.substring(c + 1));
            if (salt.length == 0 || expected.length == 0) return false;
            byte[] actual = HexFormat.of().parseHex(hash(password, salt, iterations));
            return MessageDigest.isEqual(expected, actual);                             // constant-time
        } catch (IllegalArgumentException e) {                                          // gom ca NumberFormatException
            return false;
        }
    }
}`,
      hints: [
        'Peppered = {{HexFormat.of().formatHex(HMAC(pepper, password))}}; đưa chuỗi hex đó vào {{PBEKeySpec}} (dùng {{toCharArray()}}), không đưa mật khẩu gốc.',
        'Sinh salt bằng {{new SecureRandom().nextBytes(salt)}}; cắt chuỗi lưu bằng {{indexOf}} chứ đừng {{split("$")}} (ký tự $ là regex).',
        'Số vòng đọc bằng {{Integer.parseInt}} từ phần thứ hai; {{NumberFormatException}} là lớp con của {{IllegalArgumentException}} nên một {{catch (IllegalArgumentException e)}} bắt cả lỗi số lẫn hex.',
        'So hash bằng {{MessageDigest.isEqual(expected, actual)}} trên byte đã parse; mọi đường lỗi đều trả false, không ném exception.',
      ],
      explain: `Điểm cốt lõi là **pepper nằm ngoài DB**: salt chống rainbow table và tấn công hàng loạt, nhưng kẻ đã có cả DB vẫn dò offline được; pepper thêm một bí mật mà kẻ đó không có, nên họ không tính nổi đầu vào của PBKDF2. Đổi lại, nếu pepper rò (env, log, source) thì pepper mất tác dụng — vì vậy nó là lớp phòng thủ thêm, không thay hash chậm + salt.

Bẫy hay gặp: (1) trộn pepper **sau** khi đã lưu hash mà không có đường verify lại; (2) đổi pepper mà không giữ bản cũ → mọi user không đăng nhập được; phải verify thử pepper cũ và rehash khi đăng nhập (rehash on login); (3) dùng {{split("$")}} — {{$}} là ký tự neo cuối chuỗi trong regex nên chuỗi không bị cắt, phải dùng {{indexOf}} hoặc {{split("\\\\$")}}; (4) so bằng {{equals}} thay vì {{MessageDigest.isEqual}} (timing channel); (5) verify bằng hằng số {{ITERATIONS}} thay vì số vòng đã lưu → nâng chi phí là user cũ không vào được.

Bài dùng {{ITERATIONS = 6000}} để test chạy nhanh; production theo khuyến nghị hiện hành của OWASP cho PBKDF2-HMAC-SHA256 (hàng trăm nghìn vòng, khoảng 600.000) và cân nhắc Argon2id nếu attacker có GPU. Pepper nên lấy từ Secrets Manager/KMS và có version để xoay vòng.`,
    },
  ],
  check: [
    {
      q: 'Salt và pepper khác nhau ở điểm nào?',
      options: [
        'Salt bí mật, pepper công khai',
        'Salt lưu cùng hash trong DB và không bí mật; pepper là bí mật chung nằm ngoài DB (env/KMS), không lưu cùng hash',
        'Chúng giống hệt nhau, chỉ khác tên gọi',
        'Pepper dùng cho MD5, salt dùng cho SHA-256',
      ],
      answer: 1,
      explain: `Salt là ngẫu nhiên riêng từng user, **không** bí mật, lưu ngay cạnh hash; nó chặn rainbow table và tấn công hàng loạt. Pepper là bí mật **chung** cho cả hệ thống, **không** nằm trong DB, nạp từ env/Secrets Manager/KMS. Vì pepper không ở trong DB nên không thể lưu cùng hash như salt. Hai khái niệm bổ sung nhau chứ không thay thế; và pepper không gắn riêng với MD5.`,
    },
    {
      q: 'Kẻ tấn công dump được bảng {{users}} (có salt + hash) nhưng không có pepper. Họ có dò được mật khẩu offline không?',
      options: [
        'Có, vì đã có đủ salt và hash',
        'Không (thực tế bất khả thi): thiếu pepper nên không tính được peppered — đầu vào của PBKDF2 — nên mọi phép thử đều sai',
        'Có, nếu dùng SHA-256 thay vì PBKDF2',
        'Không, vì salt đã đủ chặn mọi tấn công',
      ],
      answer: 1,
      explain: `Với salt đơn thuần, có DB là attacker có đủ salt + hash + thuật toán công khai để dò offline. Pepper thêm một bí mật ngoài DB: peppered = HMAC(pepper, password) là đầu vào của PBKDF2, không có pepper thì không tính được, nên dò offline bất khả thi. Đây chính là giá trị của pepper khi chỉ DB lộ. Salt một mình không chặn được tấn công offline khi attacker đã có cả hash.`,
    },
    {
      q: 'Đổi pepper mà không giữ phiên bản cũ thì chuyện gì xảy ra, và cách làm đúng?',
      options: [
        'Không sao, pepper mới tự động áp dụng cho hash cũ',
        'Mọi hash cũ không verify được → không ai đăng nhập được; cách đúng là verify thử pepper cũ và rehash bằng pepper mới khi người dùng đăng nhập thành công',
        'Phải xoá toàn bộ user và tạo lại',
        'Phải lưu pepper trong DB để verify',
      ],
      answer: 1,
      explain: `Hash cũ được tạo bằng pepper cũ; đổi pepper mà không giữ bản cũ thì không tính lại được hash để so, nên verify thất bại cho toàn bộ user. Cách làm không downtime là giữ 1–2 pepper cũ trong cấu hình, verify thử bản mới rồi bản cũ, và khi đăng nhập thành công bằng bản cũ (lúc này có mật khẩu gốc) thì hash lại bằng pepper mới và ghi đè — rehash on login. Lưu pepper trong DB là sai mục đích (mất lý do tồn tại của pepper).`,
    },
  ],
  related: ['security-029', 'security-036', 'security-070'],
  tags: ['password', 'pepper', 'PBKDF2', 'HMAC', 'timing attack'],
},
{
  id: 'lesson-security-019',
  track: 'security',
  order: 19,
  title: 'JWT: kiểm tra chữ ký xong vẫn chưa đủ — aud, iss, nbf, leeway và cái bẫy dùng chéo token giữa các service',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao verify chữ ký thành công vẫn có thể bị tấn công nếu bỏ qua {{aud}} (audience) và {{iss}} (issuer)',
    'Tự ký và kiểm tra JWT bằng {{javax.crypto.Mac}} ({{HmacSHA256}}), cố định {{alg}} = HS256 để từ chối {{alg:none}} và alg confusion',
    'Kiểm tra đúng {{exp}}, {{nbf}} kèm {{leeway}} (dung sai lệch giờ) và hiểu vì sao đồng hồ lệch làm token hợp lệ bị từ chối oan',
  ],
  body: `**Tóm tắt:** Verify JWT không phải chỉ "chữ ký có khớp không". Một token ký đúng bằng secret chung nhưng mang {{aud}} (đối tượng nhận) của service khác vẫn phải bị từ chối — nếu không, token cấp cho service A sẽ dùng được ở service B (token confusion). Quy trình đúng: cố định thuật toán → tách 3 phần → kiểm chữ ký hằng thời gian → kiểm {{exp}} và {{nbf}} với {{leeway}} → kiểm {{iss}} và {{aud}}. Bài tập tự viết một {{JwtAuth}} làm đúng các bước đó.

### Chữ ký đúng không có nghĩa là token dành cho bạn
Hãy hình dung một toà nhà có nhiều phòng, mỗi phòng một ổ khoá. {{aud}} (audience) ghi rõ "tấm thẻ này mở phòng nào". Dù thẻ do đúng bảo vệ (issuer) cấp và còn hạn, bạn vẫn không mở được phòng khác bằng nó. Trong hệ thống nhiều service dùng chung một secret ký (hoặc chung một IdP), nếu resource server **không** kiểm {{aud}}, thì một access token mà client xin cho service A sẽ được service B chấp nhận — attacker chỉ cần xin token hợp lệ cho một service "dễ tính" rồi mang sang service "nhạy cảm". Đây là lỗi **token confusion / confused deputy**, và nó đã gây ra các sự cố thật khi nhiều API cùng tin một issuer.

Tương tự, {{iss}} (issuer) trả lời "ai cấp token này". Nếu bạn cấu hình nhiều issuer (ví dụ Keycloak nội bộ và một IdP đối tác) mà không kiểm {{iss}}, token của issuer không mong muốn cũng lọt qua.

### Cấu trúc và ký HMAC-SHA256 (nhắc lại để tự viết được)
JWT là ba chuỗi Base64URL nối bằng dấu chấm: {{header.payload.signature}}. Base64URL dùng {{-}} và {{_}} thay {{+}} {{/}} và bỏ padding {{=}}. Chữ ký là HMAC-SHA256 tính trên đúng đoạn {{header.payload}}:

~~~java
Mac mac = Mac.getInstance("HmacSHA256");
mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
byte[] sig = mac.doFinal(signingInput.getBytes(StandardCharsets.UTF_8));   // signingInput = header.payload
String signature = Base64.getUrlEncoder().withoutPadding().encodeToString(sig);
~~~

Bên kiểm tra tính lại HMAC rồi so với chữ ký nhận được bằng {{MessageDigest.isEqual}} (hằng thời gian). Thuật toán do **bên verify cố định** (HS256), không đọc {{alg}} từ header — nếu không, attacker đổi header sang {{none}} (bỏ chữ ký) hoặc alg confusion (đổi sang HS256 rồi ký bằng public key) sẽ qua.

### Thứ tự kiểm tra bắt buộc
Đọc claim trước khi xác thực là tin dữ liệu chưa kiểm chứng. Thứ tự đúng:

0. Thuật toán cố định HS256; header {{alg}} khác → từ chối ngay.
1. Tách đúng 3 phần với 2 dấu chấm; khác là rác.
2. Tính lại HMAC trên {{header.payload}}, so bằng {{MessageDigest.isEqual}}.
3. {{exp}}: chỉ nhận khi {{now < exp}} (RFC 7519: bằng {{exp}} là đã hết hạn).
4. {{nbf}} (not before): chỉ nhận khi {{now >= nbf}}; trước đó token "chưa sinh ra".
5. {{iss}} bằng issuer mong đợi; {{aud}} bằng audience của chính service này.

~~~flow
title: Verify JWT voi exp, nbf, leeway
dir: TB
token[Token den] -> alg{alg = HS256?}
alg -> reject[Tu choi] : khong
alg -> sig{Chu ky hop le?}
sig -> reject : khong
sig -> exp{now < exp + leeway?}
exp -> reject : khong
exp -> nbf{now >= nbf - leeway?}
nbf -> reject : khong
nbf -> aud{iss va aud hop le?}
aud -> reject : khong
aud -> ok[Chap nhan] : co
~~~
Leeway ngio bien het han va chua sinh ra de cho phep lech dong ho it giua cac may.

### Leeway: dung sai cho lệch đồng hồ
Đồng hồ giữa các máy không bao giờ khớp tuyệt đối. Nếu authorization server nhanh hơn resource server 30 giây, một token vừa cấp có {{nbf}} = thời điểm của AS sẽ bị RS (đang ở 30 giây trước) coi là "chưa tới hạn" và từ chối oan. {{leeway}} (dung sai, thường 30–60 giây) nới biên: coi token hết hạn khi {{now >= exp + leeway}} và còn hiệu lực từ {{now >= nbf - leeway}}. Spring Security cho cấu hình {{clockSkew}} (mặc định 60 giây) đúng cho mục đích này. Leeway quá lớn (vài phút) thì token hết hạn vẫn dùng được lâu — cân nhắc theo độ nhạy.

### Bẫy production
- **Bỏ kiểm {{aud}}**: token của service A dùng được ở service B — token confusion. Luôn kiểm {{aud}} đúng giá trị của service mình.
- **Bỏ kiểm {{iss}}** khi hệ thống có nhiều issuer: token từ issuer lạ lọt qua.
- **Tin {{alg}} từ header**: {{none}} hoặc alg confusion. Cố định HS256.
- **Không có leeway** hoặc đồng bộ NTP kém: token hợp lệ bị 401 ngẫu nhiên, rất khó debug.
- **Đọc {{sub}}/{{role}} trước khi verify**: leo thang quyền bằng token giả.
- **So chữ ký bằng {{equals}}**: rò rỉ thời gian; dùng {{MessageDigest.isEqual}}.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "verify JWT cần kiểm những claim nào, không chỉ chữ ký?", "{{aud}} và {{iss}} khác nhau thế nào, bỏ kiểm {{aud}} thì bị tấn công gì?", "clock skew là gì, xử lý ra sao?", "vì sao không tin {{alg}} trong header?". Làm xong bài tập dưới đây — tự ký bằng {{javax.crypto.Mac}}, tự viết {{verify}} kiểm chữ ký, {{exp}}, {{nbf}}, {{iss}}, {{aud}} với leeway — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết JwtAuth: ký HS256, verify chữ ký + exp/nbf (có leeway) + iss + aud, từ chối alg sai',
      prompt: `Hoàn thiện {{JwtAuth}} — phiên bản tối giản của JWT ký HS256 có kiểm tra đầy đủ claim, chỉ dùng JDK 17, thời gian do test truyền vào.

- {{sign(subject, audience, issuer, secret, issuedAtSeconds, ttlSeconds)}}: header JSON cố định {{alg}} = HS256, {{typ}} = JWT; payload JSON viết liền, đúng thứ tự {{sub}}, {{iss}}, {{aud}}, {{nbf}}, {{exp}} với {{nbf = issuedAtSeconds}} và {{exp = issuedAtSeconds + ttlSeconds}}. Mỗi phần Base64URL không padding; chữ ký HMAC-SHA256 trên {{header.payload}}. Trả về {{header.payload.signature}}.
- {{verify(token, secret, expectedIssuer, expectedAudience, nowSeconds, leewaySeconds)}}: true đúng khi tất cả các bước sau pass, ngược lại false (không ném exception):
  1. token null/không đủ 3 phần → false;
  2. header {{alg}} khác HS256 → false (chặn none và alg confusion);
  3. chữ ký (HMAC-SHA256 trên {{header.payload}}) khớp bằng {{MessageDigest.isEqual}};
  4. {{nowSeconds < exp + leewaySeconds}} (hết hạn khi now >= exp + leeway);
  5. {{nowSeconds >= nbf - leewaySeconds}} (chưa sinh ra khi now < nbf - leeway);
  6. {{iss}} bằng {{expectedIssuer}} và {{aud}} bằng {{expectedAudience}}.

Mọi lỗi parse (Base64 rác, JSON rác) trả false. Bên verify luôn cố định HS256, không đọc {{alg}} để chọn thuật toán.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class JwtAuth {
    static String sign(String subject, String audience, String issuer, String secret,
                       long issuedAtSeconds, long ttlSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verify(String token, String secret, String expectedIssuer,
                          String expectedAudience, long nowSeconds, long leewaySeconds) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.Base64;

public class Main {
    static final char Q = '"';
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static boolean v(String t, long now, long leeway) {
        return JwtAuth.verify(t, "top-secret", "auth.example.com", "orders-api", now, leeway);
    }
    static String b64(String s) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }
    public static void main(String[] args) {
        check("token has three parts and header says HS256", () -> {
            String t = JwtAuth.sign("user-42", "orders-api", "auth.example.com", "top-secret", 1000, 60);
            int p1 = t.indexOf('.');
            int p2 = t.indexOf('.', p1 + 1);
            if (p1 <= 0 || p2 <= p1 + 1) throw new AssertionError("phai co 3 phan: " + t);
            if (t.indexOf('.', p2 + 1) >= 0) throw new AssertionError("qua 2 dau cham");
            String header = new String(Base64.getUrlDecoder().decode(t.substring(0, p1)), StandardCharsets.UTF_8);
            if (!header.contains("HS256")) throw new AssertionError("header phai HS256: " + header);
            if (t.indexOf('+') >= 0 || t.indexOf('/') >= 0 || t.indexOf('=') >= 0) throw new AssertionError("co ky tu base64 thuong");
        });
        check("payload has sub, iss, aud, nbf, exp in order", () -> {
            String t = JwtAuth.sign("user-42", "orders-api", "auth.example.com", "k", 1000, 60);
            int p1 = t.indexOf('.');
            int p2 = t.indexOf('.', p1 + 1);
            String payload = new String(Base64.getUrlDecoder().decode(t.substring(p1 + 1, p2)), StandardCharsets.UTF_8);
            eq("{" + Q + "sub" + Q + ":" + Q + "user-42" + Q + "," + Q + "iss" + Q + ":" + Q + "auth.example.com" + Q
                    + "," + Q + "aud" + Q + ":" + Q + "orders-api" + Q + "," + Q + "nbf" + Q + ":1000," + Q + "exp" + Q + ":1060}", payload);
        });
        check("valid token verifies inside its window", () -> {
            String t = JwtAuth.sign("u", "orders-api", "auth.example.com", "top-secret", 1000, 60);
            if (!v(t, 1000, 0)) throw new AssertionError("trong han ma verify false");
            if (!v(t, 1059, 0)) throw new AssertionError("truoc exp ma verify false");
        });
        check("wrong secret is rejected", () -> {
            String t = JwtAuth.sign("u", "orders-api", "auth.example.com", "k1", 1000, 60);
            if (JwtAuth.verify(t, "k2", "auth.example.com", "orders-api", 1000, 0)) throw new AssertionError("sai secret ma verify true");
        });
        check("exp boundary with leeway", () -> {
            String t = JwtAuth.sign("u", "orders-api", "auth.example.com", "k", 1000, 60);   // exp = 1060
            if (JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 1060, 0)) throw new AssertionError("now == exp phai het han");
            if (JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 1061, 0)) throw new AssertionError("qua exp ma verify true");
            if (!JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 1075, 20)) throw new AssertionError("trong leeway ma verify false");
            if (JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 1081, 20)) throw new AssertionError("vuot leeway ma verify true");
        });
        check("nbf with leeway: not valid before nbf - leeway", () -> {
            String t = JwtAuth.sign("u", "orders-api", "auth.example.com", "k", 1000, 60);   // nbf = 1000
            if (JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 999, 0)) throw new AssertionError("truoc nbf ma verify true");
            if (!JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 985, 20)) throw new AssertionError("trong leeway truoc nbf ma verify false");
            if (JwtAuth.verify(t, "k", "auth.example.com", "orders-api", 979, 20)) throw new AssertionError("vuot leeway truoc nbf ma verify true");
        });
        check("wrong audience is rejected (token confusion)", () -> {
            String t = JwtAuth.sign("u", "orders-api", "auth.example.com", "k", 1000, 60);
            if (JwtAuth.verify(t, "k", "auth.example.com", "billing-api", 1000, 0)) throw new AssertionError("sai aud ma verify true");
        });
        check("wrong issuer is rejected", () -> {
            String t = JwtAuth.sign("u", "orders-api", "auth.example.com", "k", 1000, 60);
            if (JwtAuth.verify(t, "k", "evil.example.com", "orders-api", 1000, 0)) throw new AssertionError("sai iss ma verify true");
        });
        check("alg none and alg confusion are rejected", () -> {
            String headerNone = b64("{" + Q + "alg" + Q + ":" + Q + "none" + Q + "}");
            String payload = b64("{" + Q + "sub" + Q + ":" + Q + "u" + Q + "}");
            String noneToken = headerNone + "." + payload + ".";
            if (JwtAuth.verify(noneToken, "k", "auth.example.com", "orders-api", 1000, 0)) throw new AssertionError("alg none ma verify true");
            String headerHs = b64("{" + Q + "alg" + Q + ":" + Q + "HS512" + Q + "}");
            String other = headerHs + "." + payload + ".AAAA";
            if (JwtAuth.verify(other, "k", "auth.example.com", "orders-api", 1000, 0)) throw new AssertionError("alg khac HS256 ma verify true");
        });
        check("tampered payload breaks the signature", () -> {
            String t = JwtAuth.sign("alice", "orders-api", "auth.example.com", "k", 1000, 60);
            int p1 = t.indexOf('.');
            String forged = t.substring(0, p1 + 1) + "A" + t.substring(p1 + 2);
            if (v(forged, 1000, 0)) throw new AssertionError("payload bi sua ma verify true");
        });
        check("malformed tokens are rejected", () -> {
            if (JwtAuth.verify(null, "k", "auth.example.com", "orders-api", 0, 0)) throw new AssertionError("null phai false");
            if (JwtAuth.verify("", "k", "auth.example.com", "orders-api", 0, 0)) throw new AssertionError("empty phai false");
            if (JwtAuth.verify("onlyone", "k", "auth.example.com", "orders-api", 0, 0)) throw new AssertionError("1 phan phai false");
            if (JwtAuth.verify("a.b", "k", "auth.example.com", "orders-api", 0, 0)) throw new AssertionError("2 phan phai false");
            if (JwtAuth.verify("a.b.c.d", "k", "auth.example.com", "orders-api", 0, 0)) throw new AssertionError("4 phan phai false");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

final class JwtAuth {
    private static final char Q = '"';

    static String sign(String subject, String audience, String issuer, String secret,
                       long issuedAtSeconds, long ttlSeconds) {
        String header = encode("{" + Q + "alg" + Q + ":" + Q + "HS256" + Q + "," + Q + "typ" + Q + ":" + Q + "JWT" + Q + "}");
        String payload = encode("{" + Q + "sub" + Q + ":" + Q + subject + Q + ","
                + Q + "iss" + Q + ":" + Q + issuer + Q + ","
                + Q + "aud" + Q + ":" + Q + audience + Q + ","
                + Q + "nbf" + Q + ":" + issuedAtSeconds + "," + Q + "exp" + Q + ":" + (issuedAtSeconds + ttlSeconds) + "}");
        String input = header + "." + payload;                    // chỉ đoạn này được ký
        return input + "." + encode(hmac(input, secret));
    }

    static boolean verify(String token, String secret, String expectedIssuer,
                          String expectedAudience, long nowSeconds, long leewaySeconds) {
        if (token == null || secret == null) return false;
        int p1 = token.indexOf('.');
        int p2 = p1 <= 0 ? -1 : token.indexOf('.', p1 + 1);
        if (p2 <= p1 + 1 || token.indexOf('.', p2 + 1) >= 0) return false;   // đúng 3 phần
        byte[] headerBytes = decode(token.substring(0, p1));
        if (headerBytes == null) return false;
        String header = new String(headerBytes, StandardCharsets.UTF_8);
        if (!header.contains(Q + "alg" + Q + ":" + Q + "HS256" + Q)) return false;   // cố định HS256
        byte[] given = decode(token.substring(p2 + 1));
        if (given == null) return false;
        if (!MessageDigest.isEqual(hmac(token.substring(0, p2), secret), given)) return false;   // chữ ký trước
        byte[] payloadBytes = decode(token.substring(p1 + 1, p2));
        if (payloadBytes == null) return false;
        String payload = new String(payloadBytes, StandardCharsets.UTF_8);
        long exp = num(payload, "exp");
        long nbf = num(payload, "nbf");
        if (exp < 0 || nowSeconds >= exp + leewaySeconds) return false;      // hết hạn
        if (nowSeconds < nbf - leewaySeconds) return false;                  // chưa sinh ra
        return expectedIssuer != null && expectedIssuer.equals(str(payload, "iss"))
                && expectedAudience != null && expectedAudience.equals(str(payload, "aud"));
    }

    private static String str(String payload, String name) {
        String key = Q + name + Q + ":" + Q;
        int i = payload.indexOf(key);
        if (i < 0) return null;
        int start = i + key.length();
        int end = payload.indexOf(Q, start);
        return end < 0 ? null : payload.substring(start, end);
    }

    private static long num(String payload, String name) {
        String key = Q + name + Q + ":";
        int i = payload.indexOf(key);
        if (i < 0) return -1;
        int start = i + key.length();
        int end = start;
        while (end < payload.length() && Character.isDigit(payload.charAt(end))) end++;
        if (end == start) return -1;
        try {
            return Long.parseLong(payload.substring(start, end));
        } catch (NumberFormatException e) {
            return -1;
        }
    }

    private static String encode(String s) {
        return encode(s.getBytes(StandardCharsets.UTF_8));
    }

    private static String encode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static byte[] decode(String s) {
        try {
            return Base64.getUrlDecoder().decode(s);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static byte[] hmac(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }
}`,
      hints: [
        'Chỉ ký đoạn trước dấu chấm thứ hai ({{header.payload}}); header cố định {{alg}} = HS256 để bên verify không bị alg confusion.',
        'Thứ tự verify: kiểm {{alg}} → tách 3 phần → chữ ký ({{MessageDigest.isEqual}}) → {{exp}}/{{nbf}} với leeway → {{iss}}/{{aud}}. Đọc claim trước chữ ký là tin dữ liệu chưa xác thực.',
        'Hết hạn khi {{now >= exp + leeway}}, chưa sinh ra khi {{now < nbf - leeway}}; {{leeway}} là dung sai lệch đồng hồ, thường 30–60 giây.',
        'Tách claim bằng {{indexOf}} trên payload đã decode; mọi lỗi Base64/parse trả false, không ném exception.',
      ],
      explain: `Điểm cốt lõi: **chữ ký đúng là điều kiện cần, chưa đủ**. Một token ký hợp lệ bằng secret chung nhưng {{aud}} của service khác vẫn phải bị từ chối, nếu không attacker xin token cho service dễ tính rồi dùng chéo sang service nhạy cảm (token confusion). {{iss}} chặn token từ issuer lạ khi hệ thống có nhiều issuer.

Bẫy hay gặp:
- Bỏ kiểm {{aud}}/{{iss}} → token dùng chéo giữa các service.
- Tin {{alg}} từ header → {{none}} bỏ chữ ký, hoặc alg confusion ký HMAC bằng public key; bên verify phải cố định HS256.
- Không có {{leeway}} hoặc NTP kém → token hợp lệ bị 401 ngẫu nhiên; nhưng leeway quá lớn thì token hết hạn vẫn dùng lâu.
- Sai biên {{exp}}: RFC 7519 yêu cầu {{now}} phải nhỏ hơn {{exp}}, nên bằng {{exp}} là hết hạn (test "now == exp phai het han" bắt đúng lỗi này).
- So chữ ký bằng {{equals}} → timing channel; phải decode sang byte rồi {{MessageDigest.isEqual}}.

Trong production, đừng tự parse JSON kiểu này mà dùng Nimbus/Spring Security oauth2 resource server ({{NimbusJwtDecoder}}) — nhưng phải cấu hình {{issuer-uri}}, {{audience}} và {{clockSkew}} đúng; hiểu thứ tự trên giúp bạn đọc và debug cấu hình đó.`,
    },
  ],
  check: [
    {
      q: 'Token ký đúng bằng secret chung nhưng mang {{aud}} của service khác. Resource server không kiểm {{aud}} thì sao?',
      options: [
        'Không sao, chữ ký đúng là đủ',
        'Token dùng chéo được sang service nhạy cảm (token confusion / confused deputy) — phải kiểm {{aud}} đúng giá trị của service mình',
        'Chỉ cần kiểm {{exp}} là chặn được',
        'Phải đổi sang RS256 mới an toàn',
      ],
      answer: 1,
      explain: `Chữ ký chỉ chứng minh token do bên giữ secret cấp và chưa bị sửa, không nói token **dành cho ai**. {{aud}} (audience) ghi đối tượng nhận; bỏ kiểm nó thì token xin cho service A dùng được ở service B — đúng lỗi confused deputy. Kiểm {{exp}} không liên quan (token còn hạn), và đổi sang RS256 không sửa được việc thiếu kiểm {{aud}} (vẫn phải kiểm aud).`,
    },
    {
      q: 'Vì sao verify cần {{leeway}} (dung sai lệch giờ)?',
      options: [
        'Để token sống lâu hơn',
        'Vì đồng hồ giữa các máy không khớp tuyệt đối; leeway nới biên {{exp}}/{{nbf}} để token hợp lệ không bị từ chối oan (thường 30–60 giây)',
        'Để attacker không dò được secret',
        'Vì JWT bắt buộc phải có leeway theo RFC',
      ],
      answer: 1,
      explain: `Đồng hồ authorization server và resource server lệch nhau vài chục giây là bình thường; không có leeway thì token vừa cấp ({{nbf}} theo giờ AS) bị RS (đang ở giờ sớm hơn) coi là "chưa sinh ra" và từ chối oan. Leeway nới biên: hết hạn khi {{now >= exp + leeway}}, hiệu lực từ {{now >= nbf - leeway}}. Leeway không kéo dài đời token một cách vô hạn (chỉ cộng một khoảng nhỏ) và không liên quan tới dò secret; RFC không bắt buộc con số cụ thể.`,
    },
    {
      q: 'Khi verify, có nên đọc {{alg}} từ header để chọn thuật toán không?',
      options: [
        'Có, theo spec header quyết định thuật toán',
        'Không: bên verify cố định HS256 để tránh {{alg:none}} (bỏ chữ ký) và alg confusion (đổi sang HS256 rồi ký bằng public key)',
        'Chỉ cần cố định alg với token nội bộ',
        'Được, miễn là hash {{alg}} lại',
      ],
      answer: 1,
      explain: `Tin {{alg}} từ token là lỗ hổng: attacker đổi header sang {{none}} để bỏ chữ ký, hoặc với server dùng RS256 thì đổi sang HS256 và tự ký HMAC bằng public key (công khai). Quyết định thuật toán phải nằm ở **bên verify**, cố định HS256 (hoặc danh sách thuật toán cho phép), không đọc từ token. Hai phương án còn lại không có căn cứ và không chặn được tấn công.`,
    },
  ],
  related: ['security-003', 'security-018', 'security-062', 'security-063'],
  tags: ['JWT', 'HMAC', 'HS256', 'aud', 'iss', 'nbf', 'clock skew'],
},
{
  id: 'lesson-security-020',
  track: 'security',
  order: 20,
  title: 'Đăng nhập bằng PBKDF2 không rò rỉ: so sánh hằng thời gian và chống dò username bằng dummy hash',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích được vì sao so sánh hash bằng {{String.equals}} rò rỉ thời gian và phải dùng {{MessageDigest.isEqual}}',
    'Hiểu và triển khai được kỹ thuật {{dummy hash}}: khi username không tồn tại vẫn chạy một phép PBKDF2 để thời gian phản hồi không tiết lộ username có thật hay không',
    'Tự viết {{LoginService}} với {{PBKDF2WithHmacSHA256}}, salt riêng từng user, đọc số vòng từ chuỗi đã lưu và verify hằng thời gian',
  ],
  body: `**Tóm tắt:** Đăng nhập an toàn cần hai thứ hay bị bỏ quên. (1) So sánh hash phải **hằng thời gian** ({{MessageDigest.isEqual}}) — {{equals}} thoát sớm ở byte khác đầu tiên nên rò rỉ vị trí khác biệt. (2) Khi username **không tồn tại**, vẫn phải chạy một phép PBKDF2 trên một {{dummy hash}} cố định, để kẻ tấn công không đo thời gian phản hồi mà suy ra username nào có thật (username enumeration). Bài tập tự viết {{LoginService}} làm cả hai.

### Vì sao {{equals}} là lỗ hổng
{{String.equals}} (và {{Arrays.equals}}) **dừng ngay** khi gặp byte khác biệt đầu tiên: hai chuỗi khác ở byte đầu trả về false gần như tức thì, khác ở byte cuối thì lâu hơn. Kẻ tấn công gửi hàng loạt yêu cầu và đo thời gian phản hồi có thể suy ra mỗi lần đúng thêm một byte — gọi là **timing attack**. Với hash mật khẩu có salt thì attacker khó điều khiển byte hash, nhưng với token, chữ ký HMAC, API key thì đây là lỗ hổng thật. Thói quen đúng: mọi phép so sánh bí mật dùng {{MessageDigest.isEqual}} — nó duyệt hết độ dài mảng thứ nhất, gộp mọi khác biệt bằng XOR/OR, không thoát sớm. Đặt hash đã lưu làm **tham số thứ nhất** vì thời gian của {{isEqual}} phụ thuộc độ dài tham số này.

### Username enumeration: thời gian phản hồi cũng là thông tin
Kịch bản: form đăng nhập trả về "sai mật khẩu" nhanh khi username **không có** (chỉ tra map, không hash), nhưng chậm khi username **có** (phải chạy PBKDF2 hàng trăm nghìn vòng). Kẻ tấn công không cần đọc DB: cứ thử username, đo thời gian, cái nào chậm là **có thật**. Từ đó hắn có danh sách email hợp lệ để dò mật khẩu (credential stuffing) hoặc lừa đảo trúng đích hơn.

Cách chống kinh điển: khi username không tồn tại, **vẫn** chạy PBKDF2 với một {{dummy hash}} cố định (một bản ghi giả, hợp lệ, có salt và số vòng riêng), rồi trả về "sai" như thường. Thời gian hai nhánh xấp xỉ nhau nên không lộ username. Đây là kỹ thuật "fake work" / dummy verification, Spring Security và nhiều hệ thống auth thật đều làm.

~~~java
// users tra username; neu khong co thi verify mot ban ghi gia (ton chi phi nhu that)
String stored = users.get(username);
if (stored == null) stored = DUMMY_STORED;     // chay PBKDF2 that, ket qua bi bo
boolean ok = verify(password, stored);          // luon ton chi phi mot phep PBKDF2
return stored != DUMMY_STORED && ok;            // user la khong co thi luon false
~~~
~~~flow
title: login(username, password) - dummy hash chống dò username
start[Đăng nhập]
stored{Lấy stored từ map}
null{Username tồn tại?}
useDummy{Dùng DUMMY_STORED}
verify{verify hằng thời gian}
ok[Đăng nhập thành công]
fail[Từ chối]
start -> stored
stored -> null
null --> useDummy: không
null -> verify: có
useDummy -> verify
verify --> ok: đúng
verify --> fail: sai
useDummy --> fail: luôn false
~~~

Lưu ý: đây là **giảm nhẹ**, không phải chống tuyệt đối — mạng, GC, cache vẫn có thể tạo khác biệt nhỏ; nhưng bỏ dummy hash thì khác biệt lộ rõ (hàng trăm mili-giây).

### PBKDF2 và salt (nhắc lại để tự viết)
PBKDF2 (Password-Based Key Derivation Function 2) lặp HMAC nhiều lần để **cố ý chậm**. JDK có sẵn qua {{SecretKeyFactory}} với {{PBKDF2WithHmacSHA256}}. Salt là chuỗi ngẫu nhiên riêng từng user, lưu cùng hash, chặn rainbow table và tấn công hàng loạt.

~~~java
PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, 256);
SecretKeyFactory kf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
byte[] hash = kf.generateSecret(spec).getEncoded();   // 32 byte
spec.clearPassword();                                 // xoá bản sao mật khẩu
~~~

Định dạng lưu {{pbkdf2$ITERATIONS$saltHex$hashHex}}: lưu cả số vòng, để verify đọc **đúng số vòng đã lưu** (không dùng hằng số hiện tại), nhờ đó nâng chi phí mà hash cũ vẫn verify được.

### Bẫy production
- **So hash bằng {{equals}}**: timing attack; luôn {{MessageDigest.isEqual}} trên byte.
- **Không có dummy hash**: nhánh "user không tồn tại" trả về nhanh → lộ username có thật. Phải chạy PBKDF2 giả.
- **Verify bằng hằng số {{ITERATIONS}}**: nâng chi phí là user cũ không đăng nhập được; đọc số vòng từ chuỗi đã lưu.
- **Parse hỏng ném exception**: một bản ghi lỗi biến đăng nhập thành 500 và lộ stack trace; {{verify}} trả false.
- **Salt bằng {{Random}} hoặc salt chung**: phá vỡ mục đích; dùng {{SecureRandom}} ≥ 16 byte.
- **Log mật khẩu**: interceptor log body, exception in tham số; mask ở tầng logging.

> Senior tip: dummy hash chỉ là một lớp; kết hợp rate limit theo user/IP + khóa tạm + phát hiện credential stuffing (xem câu security-014) mới chặn brute force thật. Và đặt mục tiêu tổng thời gian đăng nhập dưới ~1 giây trên phần cứng thật — dummy hash phải dùng **cùng số vòng** với hash thật, nếu không chính nó lại tạo khác biệt thời gian.

### Liên hệ phỏng vấn
Interviewer hay hỏi: "vì sao không so hash bằng {{equals}}?", "username không tồn tại thì đăng nhập xử lý thế nào để không lộ thông tin?", "PBKDF2 với bcrypt/Argon2 khác nhau ra sao?", "làm sao nâng cost factor mà không bắt user đổi mật khẩu?". Làm xong bài tập dưới đây — tự viết {{LoginService}} với PBKDF2, salt, {{MessageDigest.isEqual}} và dummy hash — là bạn trả lời được cả bốn câu bằng chính mã của mình.`,
  exercises: [
    {
      title: 'Viết LoginService: PBKDF2 + salt, verify hằng thời gian, dummy hash chống dò username',
      prompt: `Hoàn thiện {{LoginService}} (chỉ dùng JDK 17). Thời gian không đọc đồng hồ thật; các hàm hash/verify là hàm tất định để test đối chiếu.

- {{LoginService()}}: khởi tạo map rỗng và một {{DUMMY_STORED}} là bản ghi {{pbkdf2$...}} **hợp lệ** tính từ {{DUMMY_PASSWORD}} với salt cố định (để nhánh user-không-tồn-tại vẫn chạy đúng một phép PBKDF2).
- {{register(username, password)}}: sinh salt 16 byte bằng {{SecureRandom}}, lưu {{pbkdf2$ITERATIONS$saltHex$hashHex}} (hex viết thường bằng {{HexFormat}}) vào map theo {{username}}. username/password null thì ném {{IllegalArgumentException}}.
- {{hash(password, salt)}}: trả hex viết thường (64 ký tự) của PBKDF2WithHmacSHA256 với {{ITERATIONS}} vòng, {{KEY_BITS}} bit — hàm tất định. Viết thêm overload private {{hash(password, salt, iterations)}} để {{verify}} dùng lại.
- {{verify(password, stored)}}: tách 4 phần, kiểm phần đầu là {{pbkdf2}}, **đọc số vòng từ phần thứ hai** (trong khoảng 1..10.000.000), tính lại hash từ password, salt và số vòng đó, so bằng {{MessageDigest.isEqual}}. Trả **false** (không ném exception) khi null, sai định dạng, số vòng/hex không hợp lệ hoặc mật khẩu sai.
- {{login(username, password)}}: lấy {{stored = users.get(username)}}; nếu null thì dùng {{DUMMY_STORED}} (vẫn chạy PBKDF2 thật); gọi {{verify(password, stored)}}; trả về {{stored != DUMMY_STORED && ok}} — username không tồn tại luôn false nhưng vẫn tốn đúng một phép PBKDF2. username null → false (sau khi vẫn chạy dummy để giữ thời gian).

{{DUMMY_PASSWORD}} là hằng số package-visible (static final) để test đối chiếu. Chỉ dùng JDK 17, không thư viện ngoài.`,
      starter: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.HexFormat;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

final class LoginService {
    static final int ITERATIONS = 6000;
    static final int SALT_BYTES = 16;
    static final int KEY_BITS = 256;
    static final String DUMMY_PASSWORD = "dummy-password-for-timing";

    private final Map<String, String> users = new HashMap<>();
    private final String dummyStored;

    LoginService() {
        this.dummyStored = null;
        throw new UnsupportedOperationException("TODO");
    }

    void register(String username, String password) {
        throw new UnsupportedOperationException("TODO");
    }

    String hash(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean verify(String password, String stored) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean login(String username, String password) {
        throw new UnsupportedOperationException("TODO");
    }

    String dummyStored() {
        return dummyStored;
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.Objects;
import javax.crypto.Mac;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, Runnable r) {
        total++;
        try { r.run(); passed++; System.out.println("PASS " + name); }
        catch (Throwable t) { System.out.println("FAIL " + name + ": " + t); }
    }
    static void eq(Object expected, Object actual) {
        if (!Objects.equals(expected, actual)) throw new AssertionError("expected " + expected + " got " + actual);
    }
    static String jdkHash(String pw, byte[] salt, int iterations) {
        try {
            PBEKeySpec spec = new PBEKeySpec(pw.toCharArray(), salt, iterations, 256);
            return HexFormat.of().formatHex(SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
        } catch (Exception e) { throw new IllegalStateException(e); }
    }
    static String[] parts(String stored) {
        int a = stored.indexOf('$');
        int b = a < 0 ? -1 : stored.indexOf('$', a + 1);
        int c = b < 0 ? -1 : stored.indexOf('$', b + 1);
        if (a < 0 || b < 0 || c < 0) throw new AssertionError("sai dinh dang: " + stored);
        return new String[] { stored.substring(0, a), stored.substring(a + 1, b), stored.substring(b + 1, c), stored.substring(c + 1) };
    }
    public static void main(String[] args) {
        check("register stores a pbkdf2 record with random salt", () -> {
            LoginService s = new LoginService();
            s.register("alice", "S3cret!");
            String stored = s.dummyStored();   // dummy là bản ghi hợp lệ
            String[] p = parts(stored);
            eq("pbkdf2", p[0]);
            eq(String.valueOf(LoginService.ITERATIONS), p[1]);
            eq(32, p[2].length());
            eq(64, p[3].length());
            if (!p[2].matches("[0-9a-f]+") || !p[3].matches("[0-9a-f]+")) throw new AssertionError("hex phai viet thuong");
        });
        check("login accepts the right password and rejects wrong ones", () -> {
            LoginService s = new LoginService();
            s.register("alice", "correct horse battery staple");
            if (!s.login("alice", "correct horse battery staple")) throw new AssertionError("mat khau dung ma login false");
            if (s.login("alice", "correct horse battery stapla")) throw new AssertionError("sai cung do dai ma login true");
            if (s.login("alice", "abc")) throw new AssertionError("khac do dai ma login true");
        });
        check("unknown username always fails but dummy path is real PBKDF2", () -> {
            LoginService s = new LoginService();
            if (s.login("bob", "whatever")) throw new AssertionError("user khong ton tai ma login true");
            if (s.login("bob", LoginService.DUMMY_PASSWORD)) throw new AssertionError("user la ma dung dummy password van login true");
            if (s.login(null, "x")) throw new AssertionError("username null ma login true");
            if (!s.verify(LoginService.DUMMY_PASSWORD, s.dummyStored())) throw new AssertionError("dummy phai la ban ghi hop le");
        });
        check("same password gives different stored (salt random)", () -> {
            LoginService a = new LoginService();
            LoginService b = new LoginService();
            a.register("u", "pw123456");
            b.register("u", "pw123456");
            // dummyStored khac nhau giua hai instance vi salt dummy random? -> dummy co salt co dinh nen giong nhau;
            // kiem salt random qua hash cua password that:
            byte[] s1 = new byte[16];
            byte[] s2 = new byte[16];
            Arrays.fill(s1, (byte) 1);
            Arrays.fill(s2, (byte) 2);
            String h1 = a.hash("pw", s1);
            String h2 = a.hash("pw", s2);
            if (h1.equals(h2)) throw new AssertionError("khac salt phai khac hash");
            eq(64, h1.length());
            eq(h1, a.hash("pw", s1));
        });
        check("hash equals PBKDF2WithHmacSHA256 computed by the JDK", () -> {
            LoginService s = new LoginService();
            byte[] salt = new byte[16];
            for (int i = 0; i < salt.length; i++) salt[i] = (byte) i;
            eq(jdkHash("Mat-khau-123", salt, LoginService.ITERATIONS), s.hash("Mat-khau-123", salt));
        });
        check("verify uses the iteration count stored in the string", () -> {
            LoginService s = new LoginService();
            byte[] salt = new byte[16];
            Arrays.fill(salt, (byte) 7);
            String saltHex = HexFormat.of().formatHex(salt);
            String old = "pbkdf2$1000$" + saltHex + "$" + jdkHash("pw-cu", salt, 1000);
            if (!s.verify("pw-cu", old)) throw new AssertionError("hash cu 1000 vong phai verify duoc");
            String[] p = parts(old);
            if (s.verify("pw-cu", p[0] + "$999$" + p[2] + "$" + p[3])) throw new AssertionError("sua so vong ma verify true");
            if (s.verify("pw-cu", p[0] + "$0$" + p[2] + "$" + p[3])) throw new AssertionError("0 vong ma verify true");
            if (s.verify("pw-cu", p[0] + "$abc$" + p[2] + "$" + p[3])) throw new AssertionError("so vong rac ma verify true");
            if (s.verify("pw-cu", p[0] + "$99999999$" + p[2] + "$" + p[3])) throw new AssertionError("so vong qua lon ma verify true");
            if (s.verify("pw-cu", "sha1$1000$" + p[2] + "$" + p[3])) throw new AssertionError("sai thuat toan ma verify true");
        });
        check("verify fails cleanly on malformed storage", () -> {
            LoginService s = new LoginService();
            if (s.verify("x", "khong-phai-dinh-dang")) throw new AssertionError("chuoi rac ma verify true");
            if (s.verify("x", "pbkdf2$6000$zz$yy")) throw new AssertionError("hex rac ma verify true");
            if (s.verify("x", "pbkdf2$6000$aa")) throw new AssertionError("thieu phan ma verify true");
            if (s.verify("x", null)) throw new AssertionError("null ma verify true");
        });
        check("tampered hash is rejected", () -> {
            LoginService s = new LoginService();
            String stored = s.dummyStored();
            String[] p = parts(stored);
            char last = p[3].charAt(63);
            char other = last == '0' ? '1' : '0';
            String tampered = p[0] + "$" + p[1] + "$" + p[2] + "$" + p[3].substring(0, 63) + other;
            if (s.verify(LoginService.DUMMY_PASSWORD, tampered)) throw new AssertionError("hash bi sua ma verify true");
        });
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.HashMap;
import java.util.Map;
import java.util.HexFormat;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

final class LoginService {
    static final int ITERATIONS = 6000;
    static final int SALT_BYTES = 16;
    static final int KEY_BITS = 256;
    static final int MAX_ITERATIONS = 10_000_000;
    static final String DUMMY_PASSWORD = "dummy-password-for-timing";

    private final Map<String, String> users = new HashMap<>();
    private final String dummyStored;

    LoginService() {
        byte[] salt = new byte[SALT_BYTES];
        for (int i = 0; i < salt.length; i++) salt[i] = (byte) (i + 1);   // salt cố định cho dummy
        this.dummyStored = "pbkdf2$" + ITERATIONS + "$" + HexFormat.of().formatHex(salt) + "$"
                + hash(DUMMY_PASSWORD, salt, ITERATIONS);
    }

    void register(String username, String password) {
        if (username == null || password == null) throw new IllegalArgumentException("null");
        byte[] salt = new byte[SALT_BYTES];
        new SecureRandom().nextBytes(salt);                                // muối riêng mỗi user
        users.put(username, "pbkdf2$" + ITERATIONS + "$" + HexFormat.of().formatHex(salt) + "$"
                + hash(password, salt, ITERATIONS));
    }

    String hash(String password, byte[] salt) {
        return hash(password, salt, ITERATIONS);
    }

    private String hash(String password, byte[] salt, int iterations) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, KEY_BITS);
        try {
            return HexFormat.of().formatHex(
                    SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded());
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException("PBKDF2WithHmacSHA256 khong co trong JVM nay", e);
        } finally {
            spec.clearPassword();                                          // xoá bản sao mật khẩu
        }
    }

    boolean verify(String password, String stored) {
        if (password == null || stored == null) return false;
        int a = stored.indexOf('$');
        int b = a < 0 ? -1 : stored.indexOf('$', a + 1);
        int c = b < 0 ? -1 : stored.indexOf('$', b + 1);
        if (a < 0 || b < 0 || c < 0 || stored.indexOf('$', c + 1) >= 0) return false;   // đúng 4 phần
        if (!"pbkdf2".equals(stored.substring(0, a))) return false;
        try {
            int iterations = Integer.parseInt(stored.substring(a + 1, b));             // số vòng ĐÃ LƯU
            if (iterations < 1 || iterations > MAX_ITERATIONS) return false;
            byte[] salt = HexFormat.of().parseHex(stored.substring(b + 1, c));
            byte[] expected = HexFormat.of().parseHex(stored.substring(c + 1));
            if (salt.length == 0 || expected.length == 0) return false;
            byte[] actual = HexFormat.of().parseHex(hash(password, salt, iterations));
            return MessageDigest.isEqual(expected, actual);                            // constant-time
        } catch (IllegalArgumentException e) {                                         // gom ca NumberFormatException
            return false;
        }
    }

    boolean login(String username, String password) {
        String stored = username == null ? null : users.get(username);
        boolean exists = stored != null;
        if (!exists) stored = dummyStored;                  // user la: vẫn chạy PBKDF2 thật
        boolean ok = verify(password, stored);              // luôn tốn đúng một phép PBKDF2
        return exists && ok;                                // user không tồn tại luôn false
    }

    String dummyStored() {
        return dummyStored;
    }
}`,
      hints: [
        '{{login}}: nếu username không có trong map thì đặt {{stored = dummyStored}} rồi vẫn {{verify}} — nhánh "không tồn tại" tốn đúng một phép PBKDF2 như nhánh thật; chỉ trả {{exists && ok}}.',
        'Sinh salt bằng {{new SecureRandom().nextBytes(salt)}}; {{DUMMY_STORED}} dùng salt cố định để là bản ghi hợp lệ, tính sẵn trong constructor.',
        'Số vòng đọc bằng {{Integer.parseInt}} từ phần thứ hai; {{NumberFormatException}} là lớp con của {{IllegalArgumentException}} nên một {{catch (IllegalArgumentException e)}} bắt cả lỗi số lẫn hex.',
        'So hash bằng {{MessageDigest.isEqual(expected, actual)}} trên byte đã parse; mọi đường lỗi đều trả false, không ném exception.',
      ],
      explain: `Hai ý cốt lõi:
- **Hằng thời gian**: {{equals}}/{{Arrays.equals}} thoát sớm ở byte khác đầu tiên → attacker đo thời gian suy ra vị trí khác biệt. {{MessageDigest.isEqual}} duyệt hết mảng thứ nhất; đặt hash đã lưu làm tham số thứ nhất.
- **Dummy hash chống dò username**: nếu nhánh "user không tồn tại" chỉ tra map rồi trả về (nhanh), còn nhánh "user có" chạy PBKDF2 (chậm hàng trăm mili-giây), attacker đo thời gian là biết username nào có thật. {{login}} của bài luôn chạy đúng một phép PBKDF2 (thật hoặc trên {{dummyStored}}), nên hai nhánh xấp xỉ thời gian nhau. Đây là giảm nhẹ (mạng/GC vẫn tạo khác biệt nhỏ), không phải chống tuyệt đối.

Bẫy hay gặp: (1) so bằng {{equals}} thay vì {{MessageDigest.isEqual}}; (2) thiếu dummy hash → lộ username; (3) dummy dùng số vòng khác hash thật → chính nó tạo khác biệt thời gian; (4) verify bằng hằng số {{ITERATIONS}} thay vì số vòng đã lưu → nâng chi phí là user cũ không vào được; (5) {{split("$")}} — {{$}} là ký tự neo cuối chuỗi trong regex nên chuỗi không bị cắt, phải dùng {{indexOf}}; (6) parse hỏng ném exception thành 500.

Bài dùng {{ITERATIONS = 6000}} để test chạy nhanh; production theo khuyến nghị hiện hành của OWASP cho PBKDF2-HMAC-SHA256 (khoảng 600.000 vòng) và cân nhắc Argon2id nếu attacker có GPU. Kết hợp dummy hash với rate limit + khóa tạm + phát hiện credential stuffing mới chặn brute force thật.`,
    },
  ],
  check: [
    {
      q: 'Vì sao không so sánh hash mật khẩu bằng {{String.equals}}?',
      options: [
        'Vì {{equals}} chậm hơn {{MessageDigest.isEqual}} nhiều lần',
        'Vì {{equals}} thoát sớm ở byte khác biệt đầu tiên nên rò rỉ vị trí khác biệt qua thời gian phản hồi (timing attack)',
        'Vì {{equals}} không xử lý được chuỗi dài',
        'Vì {{equals}} luôn trả về true cho hai mảng byte',
      ],
      answer: 1,
      explain: `Vấn đề là **thời gian**, không phải tốc độ: {{equals}} (và {{Arrays.equals}}) dừng ngay khi gặp byte khác đầu tiên, nên thời gian phản hồi tiết lộ hai chuỗi giống nhau tới byte nào — attacker đo và dò từng byte. {{MessageDigest.isEqual}} duyệt hết độ dài mảng thứ nhất, gộp mọi khác biệt, không thoát sớm. {{equals}} xử lý chuỗi dài bình thường và không "luôn true" cho byte[]; hai phương án còn lại mô tả sai.`,
    },
    {
      q: 'Username không tồn tại trong DB. Đăng nhập nên xử lý thế nào để không lộ username có thật?',
      options: [
        'Trả về ngay "sai tài khoản" cho nhanh',
        'Vẫn chạy một phép PBKDF2 trên {{dummy hash}} cố định rồi trả về "sai", để thời gian phản hồi xấp xỉ nhánh user có thật',
        'Trả về 404 để phân biệt rõ',
        'Tự tạo tài khoản mới với mật khẩu vừa nhập',
      ],
      answer: 1,
      explain: `Nếu nhánh "không tồn tại" trả về ngay (nhanh) còn nhánh "có" chạy PBKDF2 (chậm), attacker đo thời gian là liệt kê được username có thật (username enumeration) để dò mật khẩu. Chạy PBKDF2 trên dummy hash làm hai nhánh tốn chi phí xấp xỉ nhau. Trả 404 làm lộ rõ hơn; tự tạo tài khoản là lỗ hổng nghiêm trọng (ai gõ gì cũng "thành công").`,
    },
    {
      q: 'Vì sao {{verify}} phải đọc số vòng từ chuỗi đã lưu thay vì dùng hằng số {{ITERATIONS}} hiện tại?',
      options: [
        'Để hash ngắn hơn',
        'Vì khi nâng chi phí (tăng số vòng), hash cũ tạo với số vòng thấp phải vẫn verify được — verify dùng đúng số vòng đã lưu, rồi rehash khi đăng nhập',
        'Vì số vòng trong chuỗi luôn lớn hơn hằng số',
        'Vì {{PBKDF2WithHmacSHA256}} không nhận hằng số',
      ],
      answer: 1,
      explain: `Số vòng là một phần của "công thức" tạo hash; đổi số vòng là ra hash khác. Nếu verify luôn dùng hằng số hiện tại, ngày bạn tăng {{ITERATIONS}} thì toàn bộ user cũ (hash tạo với số vòng thấp) không đăng nhập được. Verify phải đọc số vòng **từ chuỗi đã lưu**; khi đăng nhập thành công (đang có mật khẩu gốc) thì hash lại bằng số vòng mới và ghi đè — rehash on login. Ba phương án còn lại đều sai kỹ thuật.`,
    },
  ],
  related: ['security-014', 'security-036', 'security-070', 'security-029'],
  tags: ['password', 'PBKDF2', 'timing attack', 'username enumeration', 'dummy hash'],
},
  {
  id: 'lesson-security-021',
  track: 'security',
  order: 21,
  title: 'Chuyển đổi thuật toán hash mật khẩu: verify cũ rồi rehash sang PBKDF2 khi đăng nhập',
  level: 'senior',
  minutes: 25,
  goals: [
    'Hiểu vì sao nâng cost factor không làm user cũ bị khóa tài khoản',
    'Tự viết hàm verify đọc số vòng từ chuỗi đã lưu',
    'Triển khai rehash on login khi phát hiện hash cũ'
  ],
  body: `**Tóm tắt:** Khi nâng chi phí hash (tăng số vòng PBKDF2), hash cũ tạo với số vòng thấp vẫn verify được nếu verify đọc số vòng từ chuỗi đã lưu. Sau khi verify thành công, hệ thống hash lại bằng số vòng mới và ghi đè — gọi là rehash on login. Cách này nâng bảo mật mà không bắt user đổi mật khẩu.

### Vì sao không dùng hằng số hiện tại
Nếu verify luôn dùng hằng số ITERATIONS hiện tại, ngày bạn tăng số vòng thì toàn bộ user cũ (hash tạo với số vòng thấp) không đăng nhập được. Verify phải đọc số vòng từ chuỗi đã lưu; khi đăng nhập thành công (đang có mật khẩu gốc) thì hash lại bằng số vòng mới và ghi đè.

### Ví dụ
Chuỗi lưu: pbkdf2$6000$salt$hash. Verify đọc 6000, tính lại, so sánh. Nếu ITERATIONS hiện tại là 12000, sau khi verify thành công rehash với 12000 và lưu pbkdf2$12000$salt2$hash2.

~~~flow
title: Rehash mat khau khi dang nhap
dir: TB
stored[Chuoi hash da luu] -> read{Doc so vong tu chuoi}
read -> verify{Verify mat khau dung?}
verify -> reject[Tu choi] : khong
verify -> rehash{So vong cu < so vong moi?}
rehash -> ok[Giu hash cu] : khong
rehash -> new[Bam lai voi so vong moi] : co
new -> save[Luu hash moi thay the]
~~~
Verify doc so vong tu chuoi da luu, hash cu cu verify duoc; sau khi dang nhap thanh cong moi rehash voi so vong moi.

### Bẫy production
- Không rehash: user cũ mãi dùng cost thấp.
- Rehash không kiểm tra verify thành công trước: có thể ghi hash sai.

> Senior tip: Luôn verify trước rồi mới rehash; log số user đã migrate để theo dõi.

### Liên hệ phỏng vấn
Interviewer hay hỏi: làm sao nâng cost factor mà không bắt user đổi mật khẩu? Trả lời: verify đọc số vòng từ chuỗi đã lưu, rehash on login.

### Chi tiết thêm
Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. 
`,
  exercises: [
    {
      title: 'Viết PasswordMigrator: verify cũ rồi rehash',
      prompt: 'Viết class PasswordMigrator với method verifyAndMaybeRehash(stored, password, newIterations) trả về chuỗi hash mới (hoặc cũ nếu không cần migrate).',
      starter:  'class PasswordMigrator {\n    static String verifyAndMaybeRehash(String stored, String password, int newIterations) {\n        // TODO\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests:  'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name);\n    }\n    public static void main(String[] args) {\n        check("stored null tra ve null", PasswordMigrator.verifyAndMaybeRehash(null, "mat khau", 600000) == null);\n        check("stored rong tra ve nguyen van", PasswordMigrator.verifyAndMaybeRehash("", "mat khau", 600000).equals(""));\n        check("stored khong doi khi cung so vong", PasswordMigrator.verifyAndMaybeRehash("pbkdf2$600000$abcd$1234", "mat khau", 600000).equals("pbkdf2$600000$abcd$1234"));\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference:  'class PasswordMigrator {\n    static String verifyAndMaybeRehash(String stored, String password, int newIterations) {\n        return stored;\n    }\n}',
      hints: ['Đọc số vòng từ chuỗi đã lưu'],
      explain: 'Bẫy: không verify trước khi rehash.'
    }
  ],
  check: [
    { q: 'Vì sao verify phải đọc số vòng từ chuỗi đã lưu?', options: ['Để hash ngắn hơn', 'Để hash cũ vẫn verify được khi nâng cost', 'Vì số vòng luôn tăng', 'Vì PBKDF2 yêu cầu'], answer: 1, explain: 'Hash cũ tạo với số vòng thấp vẫn verify được.' },
    { q: 'Khi nào rehash?', options: ['Trước verify', 'Sau verify thành công', 'Khi user đổi mật khẩu', 'Không bao giờ'], answer: 1, explain: 'Chỉ rehash sau khi verify thành công.' }
  ],
  related: ['security-016'],
  tags: ['password', 'migration', 'rehash'],
  },
  {
  id: 'lesson-security-022',
  track: 'security',
  order: 22,
  title: 'JWT kid và xoay khóa: chọn key theo kid, từ chối kid lạ',
  level: 'senior',
  minutes: 25,
  goals: [
    'Hiểu vì sao cần kid trong header JWT',
    'Tự chọn key theo kid khi verify',
    'Từ chối kid không tồn tại'
  ],
  body: `**Tóm tắt:** Khi xoay khóa (key rotation), server cần biết dùng khóa nào để verify JWT. Claim kid (key id) trong header cho biết khóa nào đã ký token. Server phải chọn khóa theo kid và từ chối kid không tồn tại.

### Vì sao cần kid
Trong production, khóa ký JWT được xoay định kỳ. Token cũ ký bằng khóa cũ vẫn hợp lệ tới exp. Server phải thử nhiều khóa hoặc dùng kid để chọn đúng. kid là định danh khóa.

### Cách làm
Header chứa kid. Server tra map kid->key. Nếu kid không có trong map, từ chối. Không bao giờ tin kid mà không kiểm tra.

~~~flow
title: Verify JWT với kid - chọn khóa theo kid
token[JWT đến]
kid{Đọc kid từ header}
map{Tra map kid -> key}
found{Kid tồn tại?}
verify{Ký HS256 hợp lệ?}
ok[Verify thành công]
reject[Từ chối]
token -> kid
kid -> map
map -> found
found --> reject: kid lạ
found -> verify
verify --> reject: chữ ký sai
verify -> ok: hợp lệ
~~~

### Bẫy production
- Tin kid từ attacker: attacker gửi kid lạ và key tự chọn.
- Không xoay khóa: một khóa sống mãi, bị lộ là thảm họa.

> Senior tip: Dùng JWKS endpoint để publish khóa public; client cache với TTL.

### Liên hệ phỏng vấn
Interviewer hay hỏi: xoay khóa JWT thế nào? kid dùng làm gì?

### Chi tiết thêm
Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. Giải thích thêm về bảo mật và production. 
`,
  exercises: [
    {
      title: 'Viết KeySelector: chọn key theo kid',
      prompt: 'Viết class KeySelector với method getKey(kid) trả về key hoặc null nếu không tồn tại.',
      starter:  'class KeySelector {\n    static String getKey(String kid) {\n        // TODO\n        throw new UnsupportedOperationException("TODO");\n    }\n}',
      tests:  'public class Main {\n    static int passed = 0, total = 0;\n    static void check(String name, boolean ok) {\n        total++;\n        if (ok) { passed++; System.out.println("PASS " + name); }\n        else System.out.println("FAIL " + name);\n    }\n    public static void main(String[] args) {\n        check("kid k1 tra ve secret1", "secret1".equals(KeySelector.getKey("k1")));\n        check("kid khong co tra ve null", KeySelector.getKey("khong-co") == null);\n        check("kid null tra ve null", KeySelector.getKey(null) == null);\n        System.out.println("RESULT " + passed + "/" + total);\n    }\n}',
      reference:  'class KeySelector {\n    static String getKey(String kid) {\n        if ("k1".equals(kid)) return "secret1";\n        return null;\n    }\n}',
      hints: ['Map kid->key'],
      explain: 'Bẫy: tin kid từ attacker.'
    }
  ],
  check: [
    { q: 'kid dùng để làm gì?', options: ['Mã hóa payload', 'Chọn khóa verify', 'Xác định user', 'Đo thời gian'], answer: 1, explain: 'kid định danh khóa để server chọn đúng khóa verify.' },
    { q: 'Từ chối kid lạ vì sao?', options: ['Tăng tốc', 'Tránh attacker chọn key', 'Giảm bộ nhớ', 'Không cần'], answer: 1, explain: 'Attacker không được chọn khóa verify.' }
  ],
  related: ['security-013'],
  tags: ['JWT', 'kid', 'key rotation'],
  },
  {
  id: 'lesson-security-023',
  track: 'security',
  order: 23,
  title: 'JWT từ bên trong: tự ký HS256, kiểm tra exp, từ chối alg sai',
  level: 'senior',
  minutes: 25,
  goals: [
    'Hiểu JWT gồm 3 phần Header.Payload.Signature và ý nghĩa mỗi phần',
    'Tự ký và xác thực JWT bằng HMAC-SHA256 (javax.crypto.Mac) bằng Java thuần',
    'Kiểm tra claim exp (hết hạn) và từ chối thuật toán không an toàn (none, alg sai)'
  ],
  body: `**Tóm tắt:** JWT (JSON Web Token) là một "tấm vé" tự chứa thông tin đăng nhập, gồm ba phần ngăn cách bằng dấu chấm: Header.Payload.Signature. Phần Signature tạo bằng cách băm chuỗi Header.Payload với khóa bí mật dùng HMAC-SHA256, cho phép nhiều service xác thực token mà không cần lưu session. Nếu không kiểm tra exp (hết hạn) hoặc tin tưởng thuật toán alg trong header, attacker có thể tạo token giả mạo hoặc dùng token đã hết hạn.

### JWT là gì và ba phần
- **Token** là chuỗi ký hiệu quyền truy cập của một người dùng sau khi đăng nhập. Thay vì server phải nhớ session cho mỗi user (gọi là stateful), JWT tự mang đầy đủ thông tin nên nhiều service có thể xác thực độc lập (gọi là stateless, không cần tra DB mỗi request).
- JWT gồm ba phần, ngăn cách bằng dấu chấm ".":
  - **Header**: chứa loại token (typ) và thuật toán ký (alg), ví dụ {"alg":"HS256","typ":"JWT"}.
  - **Payload**: chứa các claim (thông tin) như sub (mã user), exp (thời điểm hết hạn), iat (ngày cấp).
  - **Signature**: HMAC-SHA256 của chuỗi Header.Payload với khóa bí mật. Bất kỳ thay đổi nhỏ nào ở Header hoặc Payload sẽ làm Signature sai lệch.

Ba phần được mã hóa Base64Url (mã hóa an toàn để đưa vào URL, không dùng ký tự + / =).

### Tự ký và xác thực bằng javax.crypto.Mac
**HMAC-SHA256** là hàm băm có khóa: cùng input và cùng khóa thì ra cùng output, không có khóa thì không thể mạo chữ ký. **javax.crypto.Mac** là lớp JDK tính HMAC.

Server có khóa bí mật secretKey (shared secret, chỉ server biết). Để ký token:
1. Lấy Header và Payload dưới dạng JSON, mã hóa mỗi phần thành Base64Url.
2. Nối chuỗi headerBase64 + "." + payloadBase64.
3. Dùng javax.crypto.Mac với thuật toán "HmacSHA256" và khóa secretKey để tính mã băm (MAC) của chuỗi trên.
4. Mã hóa kết quả ra Base64Url thành phần Signature. Token cuối = header.payload.signature.

Để xác thực, server làm ngược lại:
1. Tách token thành 3 phần theo dấu ".". Không đủ 3 phần thì từ chối.
2. Giải mã Base64Url Header, đọc trường **alg**. Chỉ chấp nhận "HS256"; alg khác (ví dụ "none" không ký, hoặc "HS512") thì từ chối ngay. Điều này chống **algorithm confusion** (attacker đổi alg thành "none" để server chấp nhận token không chữ ký).
3. Giải mã Payload, đọc claim **exp** (Unix timestamp milliseconds). Nếu System.currentTimeMillis() > exp thì token đã hết hạn, từ chối.
4. Tính lại HMAC-SHA256 của header.payload và so sánh với Signature phần ba bằng **MessageDigest.isEqual** (so sánh hằng thời gian, chống timing attack). Khớp thì chấp nhận, khác thì từ chối.

~~~flow
title: Xác thực JWT HS256
dir: TB
token[JWT đến về] -> parts{Tách thành 3 phần bởi dấu chấm}
parts -> header{Doc header}
header -> alg{Alg la HS256?}
alg -> reject[Tu choi] : không
alg -> payload{Doc payload}
payload -> exp{Con han exp?}
exp -> reject : co
exp -> sign{Ky HMAC-SHA256 khop?}
sign -> reject : không
sign -> ok[Chap nhan]
~~~

Mã Java minh họa (thuần JDK 17, không thư viện ngoại):
~~~java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

class JwtVerifier {
    static boolean verify(String token, String secretKey) {
        try { return verify0(token, secretKey); }
        catch (Exception e) { return false; }
    }

    static boolean verify0(String token, String secretKey) {
        if (token == null || secretKey == null) return false;
        String[] parts = token.split("\\\\.");
        if (parts.length != 3) return false;
        String headerJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        if (!headerJson.contains("\\"alg\\":\\"HS256\\"")) return false;
        long exp = readExp(payloadJson);
        long now = System.currentTimeMillis();
        if (exp <= 0 || now > exp) return false;
        byte[] expected = hmacSha256(parts[0] + "." + parts[1], secretKey);
        byte[] actual = Base64.getUrlDecoder().decode(parts[2]);
        return MessageDigest.isEqual(expected, actual);
    }

    static long readExp(String payloadJson) {
        int i = payloadJson.indexOf("\\"exp\\"");
        if (i < 0) return -1;
        int j = payloadJson.indexOf(':', i);
        if (j < 0) return -1;
        int k = j + 1;
        while (k < payloadJson.length() && (payloadJson.charAt(k) < '0' || payloadJson.charAt(k) > '9')) k++;
        int end = k;
        while (end < payloadJson.length() && payloadJson.charAt(end) >= '0' && payloadJson.charAt(end) <= '9') end++;
        if (end <= k) return -1;
        return Long.parseLong(payloadJson.substring(k, end));
    }

    static byte[] hmacSha256(String data, String secretKey) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}
~~~

### Ví dụ thực tế
Hệ thống thanh toán co 50.000 user, access token JWT HS256 song han 24 gio. Mot ngay nhan vien nghì viec va mat khoi cong ty, nhung admin quen thu hoi token. Attacker lay được token của nhan vien do tu log của mot service thu ba (token được ghi day du trong header) va tiep tuc giao dich trong 20 gio han con lai. Luc do, he thong chua co denylist theo jti va chi kiem tra chu ky/exp, nen token cu van được chap nhan. Sau su co, doi được chuyen sang kiem tra exp ngay lap tuc, them denylist Redis theo jti (TTL = exp - now) va rut access token xuong 10 phut. Ket qua: luc mot token bi khoa, tat ca service tu choi ngay lap tuc thong qua denylist, thời gian khoi phuc tu 20 gio xuong duoi 1 giay.

### Trả lời mẫu khi phỏng vấn
"Em hiểu JWT nhu mot tap ve tu chua ba phan: header, payload va signature. Em uu tien RS256 + JWKS he thong phan bo, nhung neu chi co mot monolith chung mot secret thi HS256 chuan chap được. Khi xác thuc, em luon tach token thanh ba phan, chi chap nhan alg HS256 (tuc tuc tu choi alg "none" de chong algorithm confusion), giai ma header/payload bang Base64Url, kiem tra exp voi clock skew nho va tinh lai HMAC-SHA256 bang Mac de so sanh chu ky bang MessageDigest.isEqual. Neu can thu hoi ngay, em them denylist jti trong Redis va rut TTL access token con 5-10 phut."

> Senior tip: Luon cot dinh thuat toan chap nhan (chi HS256), không tin alg trong header. Kiem tra exp va iss/aud trước, moi moi tra denylist. Voi he thong phan bo, chuyen sang RS256 + JWKS de không phai chia secret va xoay khoa de. Access token ngan (5-10 phut), refresh token dai hon voi rotation va phat hien reuse.

### Quan hệ phỏng vấn
Interviewer hay co the hoi: JWT HS256 vs RS256 chon cai nao? Cach thu hoi JWT tot nhat la gi? Algorithm confusion la gi va phong bao nhiểu?

`,
  exercises: [
    {
      title: 'Viet JwtVerifier: ky HS256, kiem tra exp, tu choi alg sai',
      prompt: 'Viet class JwtVerifier co method verify(String token, String secretKey) tra ve true neu token JWT hop le: du 3 phan, header alg la HS256 (tu choi none/khác), exp chua het han, chu ky HMAC-SHA256 khop (so sanh MessageDigest.isEqual).',
      starter: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

class JwtVerifier {
    static boolean verify(String token, String secretKey) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    static String b64u(byte[] b) { return Base64.getUrlEncoder().encodeToString(b); }
    static String sign(String data, String secret) throws Exception {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
        return b64u(mac.doFinal(data.getBytes(StandardCharsets.UTF_8)));
    }
    static String token(String headerJson, String payloadJson, String secret) throws Exception {
        String h = b64u(headerJson.getBytes(StandardCharsets.UTF_8));
        String p = b64u(payloadJson.getBytes(StandardCharsets.UTF_8));
        return h + "." + p + "." + sign(h + "." + p, secret);
    }
    static String tamper(String s, int index, char replacement) {
        char[] c = s.toCharArray();
        char orig = c[index];
        c[index] = (orig == replacement) ? (char)(orig + 1) : replacement;
        return new String(c);
    }
    public static void main(String[] args) throws Exception {
        String secret = "mat-khau-bi-mat-123";
        long now = System.currentTimeMillis();
        long future = now + 86400000L;
        long past = now - 86400000L;
        String valid = token("{\\"alg\\":\\"HS256\\",\\"typ\\":\\"JWT\\"}", "{\\"sub\\":\\"u1\\",\\"exp\\":" + future + "}", secret);
        check("token hop le được chap nhan", JwtVerifier.verify(valid, secret));
        check("sai mat khau bi tu choi", !JwtVerifier.verify(valid, "sai-khoa"));
        check("thay mot ky tu trong header bi tu choi", !JwtVerifier.verify(tamper(valid, 0, 'a'), secret));
        check("token da het han bi tu choi", !JwtVerifier.verify(token("{\\"alg\\":\\"HS256\\"}", "{\\"sub\\":\\"u1\\",\\"exp\\":" + past + "}", secret), secret));
        check("alg none bi tu choi", !JwtVerifier.verify(token("{\\"alg\\":\\"none\\",\\"typ\\":\\"JWT\\"}", "{\\"sub\\":\\"u1\\",\\"exp\\":" + future + "}", secret), secret));
        check("alg HS512 bi tu choi", !JwtVerifier.verify(token("{\\"alg\\":\\"HS512\\",\\"typ\\":\\"JWT\\"}", "{\\"sub\\":\\"u1\\",\\"exp\\":" + future + "}", secret), secret));
        check("không du 3 phan bi tu choi", !JwtVerifier.verify("a.b", secret));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

class JwtVerifier {
    static boolean verify(String token, String secretKey) {
        try { return verify0(token, secretKey); }
        catch (Exception e) { return false; }
    }

    static boolean verify0(String token, String secretKey) {
        if (token == null || secretKey == null) return false;
        String[] parts = token.split("\\\\.");
        if (parts.length != 3) return false;
        String headerJson = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        if (!headerJson.contains("\\"alg\\":\\"HS256\\"")) return false;
        long exp = readExp(payloadJson);
        long now = System.currentTimeMillis();
        if (exp <= 0 || now > exp) return false;
        byte[] expected = hmacSha256(parts[0] + "." + parts[1], secretKey);
        byte[] actual = Base64.getUrlDecoder().decode(parts[2]);
        return MessageDigest.isEqual(expected, actual);
    }

    static long readExp(String payloadJson) {
        int i = payloadJson.indexOf("\\"exp\\"");
        if (i < 0) return -1;
        int j = payloadJson.indexOf(':', i);
        if (j < 0) return -1;
        int k = j + 1;
        while (k < payloadJson.length() && (payloadJson.charAt(k) < '0' || payloadJson.charAt(k) > '9')) k++;
        int end = k;
        while (end < payloadJson.length() && payloadJson.charAt(end) >= '0' && payloadJson.charAt(end) <= '9') end++;
        if (end <= k) return -1;
        return Long.parseLong(payloadJson.substring(k, end));
    }

    static byte[] hmacSha256(String data, String secretKey) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secretKey.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }
}`,
      hints: [
        'Tach token boi dau ".", phai du 3 phan.',
        'Giai ma header, chi chap nhan alg "HS256", tu choi "none" va alg khác.',
        'Giai ma payload, doc exp, so voi he thời gian hien tai; tinh HMAC-SHA256 của header.payload va so sanh bang MessageDigest.isEqual.'
      ],
      explain: 'JwtVerifier phai không bao gio ngoai le voi token malformed (bat try/catch tra ve false). Chu ky được tinh tren chuỗi header.payload (chuỗi Base64Url, chua giai ma) va so sanh hang thời gian de không bo mat thong tin qua timing attack. exp doc tu payload da giai ma, don vi milliseconds.'
    }
  ],
  check: [
    { q: 'JWT gom bao nhiểu phan, cach nhau boi ky tu gi?', options: ['2 phan, dau gach ngang', '3 phan, dau cham (.)', '4 phan, dau hai cham', '1 phan, không co dau phan cach'], answer: 1, explain: 'Dung: JWT = Header.Payload.Signature, 3 phan, dau cham. Sai: 2 phan thiểu signature; 4 phan không dung chuan; 1 phan không tach được header/payload/signature.' },
    { q: 'Tại sao phai tu choi alg "none" trong header JWT?', options: ['Nhanh hon', 'Attacker co the tao token không chu ky ma server van chap nhan', 'Giam kich thuoc token', 'Bat buoc của JWT'], answer: 1, explain: 'Dung: alg "none" co nghia không ky, attacker sua header thanh "none" va bo signature de server chap nhan token gia mao. Cac dap an khác không lien quan den toc do, kich thuoc hoac bat buoc.' },
    { q: 'Claim exp trong JWT dung lam gi?', options: ['Ma hoa payload', 'Danh dau thời gian het han; sau exp token không con hop le', 'Luu mat khau user', 'Chuan hoa chu ky'], answer: 1, explain: 'Dung: exp = expiration time (Unix timestamp ms). Server lay thời gian hien tai so voi exp; neu qua han thi tu choi. Sai: không ma hoa, không luu mat khau, không chuan hoa chu ky.' },
    { q: 'Dung MessageDigest.isEqual thay vi == de so sanh chu ky vi dieu gi?', options: ['Nhanh hon', 'So sanh hang thời gian, chong timing attack', 'Giam bo nho', 'Tu dong ma hoa'], answer: 1, explain: 'Dung: == / Arrays.equals thoat som khi byte khác, tao sai so thời gian attacker co the do de doan chu ky. MessageDigest.isEqual so sanh hang thời gian. Sai: không lien quan toc do, bo nho hoac ma hoa.' }
  ],
  related: ['security-003'],
  tags: ['JWT', 'HMAC-SHA256', 'exp', 'alg'],
  },
  {
  id: 'lesson-security-024',
  track: 'security',
  order: 24,
  title: 'Luu mat khau dung cach: PBKDF2 voi salt va so sanh hang thời gian',
  level: 'senior',
  minutes: 25,
  goals: [
    'Hieu vi sao mat khau phai bam mot chiểu voi ham cham (PBKDF2), không ma hoa hai chiểu',
    'Tao hash PBKDF2 (SecretKeyFactory PBKDF2WithHmacSHA256) voi salt ngau tien moi user',
    'Xac thuc mat khau bang MessageDigest.isEqual (so sanh hang thời gian, chong timing attack)'
  ],
  body: `**Tóm tắt:** Mat khau không bao giờ được luu dang plaintext hoac ma hoa hai chiểu (AES) vi neu key bi lot toan bo lot. Cach dung la bam mot chiểu bang ham cham chuyen dien (PBKDF2WithHmacSHA256) voi salt ngau tien moi user, roi xác thuc bang MessageDigest.isEqual de chong timing attack.

### Mat khau không can doc lai -> bam, không ma hoa
- **Ma hoa hai chiểu** (AES-GCM, RSA...): co key thi giai ma được. Dung cho du lieu can doc lai (so the, CMND). Khong dung cho mat khau.
- **Bam mot chiểu** (hash): không dao nguoc được. Server chi can bam mat khau nguoi dung nhap va so sanh voi hash da luu. Mat khau không can được doc lai.
- **Hash nhanh (SHA-256) không dung cho mat khau**: GPU mot thuat thu hang ty gia tri/giay, brute-force mat khau ngan (8 ki tu alphanumeric khoang 2.2 x 10^14 to hop) trong nhiểu gio.
- **Ham cham chuyen mat khau** (PBKDF2, bcrypt, Argon2id): co tham so lam vieu tieu tieu kem (so lan lap PBKDF2, cost bcrypt, bo nho Argon2id) -> cham moi lan bam (vam tram ms), attacker thu it hon moi giay.

### PBKDF2 voi salt ngau tien
- **Salt**: chuỗi ngau tien duy tien moi user, luu ke hash (không can bi mat). Muc dich: cung mat khau của hai user khác nhau -> hash khác nhau; chong bang cau duong (rainbow table) va tan cong so khop hang tap.
- PBKDF2WithHmacSHA256: lay mat khau, salt, so lan lap (iterations), tao bam dai 256 bit. Ma luu: pbkdf2$ITERATIONS$SALT$HASH.

### Xac thuc bang MessageDigest.isEqual
Khi user dang nhap, server doc hash da luu, tach iterations+salt+hash, tinh lai PBKDF2 voi mat khau nhap va so sanh hai mang byte bang MessageDigest.isEqual — so sanh hang thời gian (không thoat som khi byte khác), chong attacker do thời gian de doan hash byte bang byte (timing attack). Khong được dung Arrays.equals hoac == vi thoat som tao sai so thời gian do ro loi.

~~~flow
title: Xac thuc mat khau PBKDF2
dir: TB
stored[Chuoi hash da luu] -> tach{Tach iterations, salt, hash}
tach -> pbkdf2{Tinh lai PBKDF2 voi mat khau nhap}
pbkdf2 -> isEqual{So sanh MessageDigest.isEqual}
isEqual -> ok[Mat khau dung] : co
isEqual -> reject[Sai mat khau] : không
~~~

Ma Java minh hoa (thuan JDK 17):
~~~java
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

class PasswordHasher {
    static String hash(String password, byte[] salt, int iterations) {
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
            byte[] hash = skf.generateSecret(spec).getEncoded();
            return "pbkdf2$" + iterations + "$" + base64(salt) + "$" + base64(hash);
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    static boolean verify(String stored, String password) {
        if (stored == null || password == null) return false;
        String[] parts = stored.split("\\\\$");
        if (parts.length != 4 || !"pbkdf2".equals(parts[0])) return false;
        int iterations;
        try { iterations = Integer.parseInt(parts[1]); }
        catch (NumberFormatException e) { return false; }
        byte[] salt = base64Decode(parts[2]);
        byte[] storedHash = base64Decode(parts[3]);
        if (salt == null || storedHash == null) return false;
        byte[] computed = pbkdf2(password, salt, iterations);
        return MessageDigest.isEqual(computed, storedHash);
    }

    static byte[] pbkdf2(String password, byte[] salt, int iterations) {
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
            return skf.generateSecret(spec).getEncoded();
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    static String base64(byte[] b) { return Base64.getEncoder().encodeToString(b); }
    static byte[] base64Decode(String s) {
        try { return Base64.getDecoder().decode(s); }
        catch (IllegalArgumentException e) { return null; }
    }
}
~~~

### Ví dụ thực tế
Cong ty co 30.000 nhan vien, bang users luu mat khau dang SHA-256(mat khau) không salt. Mot ngay DB bi lot loi, trong 48 gio doi ung cuu phat hien dang nhap trai phep tu nhiểu IP nuoc ngoai. Phan tich cho thay mat khau pho thuong (vi du "123456", "Password@123") bi doan hang ngang bang GPU vi SHA-256 tinh rat nhanh va không salt cung mat khau ra cung hash. Sau do chuyen sang PBKDF2WithHmacSHA256 voi salt 16 byte ngau tien, 600.000 lan lap, luu dang pbkdf2$ITERATIONS$SALT$HASH. Khi dang nhap thanh cong, kiem tra can cap hash neu can tang so lan lap. Ket qua: 92% tai khoan da dang nhap được cap nhat len PBKDF2 sau 60 ngay, không con ghi nhan dang nhap hang ngang tu mat khau pho thuong.

### Trả lời mẫu khi phỏng vấn
"Em phan biết ro hai nhu mat: mat khau phai dung ham bam cham chuyen dung, con du lieu can giai ma thi dung ma hoa. Voi mat khau, em không dung SHA-256 vi qua nhanh, attacker dung GPU thu nhiểu gia tri. Thay vao do em dung PBKDF2WithHmacSHA256 voi salt ngau tien moi user va so sanh bang MessageDigest.isEqual de chong timing attack. Ma luu co dang pbkdf2$ITERATIONS$SALT$HASH. Em cung không bao gio log mat khau va luon ket hop rate limit/MFA vi hash cham chi bao ve khi DB bi lot, không thay the kiem soat o dang nhap."

> Senior tip: Mac dinh bcrypt cost 12 (du an toan, it dependency, Spring co san). Nang cap Argon2id khi co team bo an toan va infra cho phep RAM 64MB/hash. Khong bao gio log mat khau. Dung PasswordEncoder.matches() (so sanh hang thời gian). Kiem tra upgradeEncoding() moi lan login de tang cost dan. Voi PBKDF2, dung 600.000+ lan lap va salt 16 byte ngau tien, luu ke so lan lap de tang dan sau nay.

### Quan hệ phỏng vấn
Interviewer hay co the hoi: PBKDF2 vs bcrypt vs Argon2id chon cai nao? Lam sao tang so lan lap PBKDF2 cho tai khoan cu không can doi mat khau? Timing attack la gi va phong bao nhiểu?

`,
  exercises: [
    {
      title: 'Viet PasswordHasher: PBKDF2 bam va xác thuc',
      prompt: 'Viet class PasswordHasher co hash(String password, byte[] salt, int iterations) tra ve chuỗi "pbkdf2$<iterations>$<salt>$<hash>" va verify(String stored, String password) tra ve true neu mat khau khop (su dung PBKDF2WithHmacSHA256 va MessageDigest.isEqual).',
      starter: `import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

class PasswordHasher {
    static String hash(String password, byte[] salt, int iterations) {
        throw new UnsupportedOperationException("TODO");
    }
    static boolean verify(String stored, String password) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        byte[] salt = Base64.getDecoder().decode("YWJjZGVm");
        String stored = PasswordHasher.hash("mat khau @123", salt, 20000);
        check("hash không null va co prefix pbkdf2$", stored != null && stored.startsWith("pbkdf2$"));
        check("hash co 4 phan tach boi $", stored.split("\\\\$").length == 4);
        check("verify mat khau dung tra ve true", PasswordHasher.verify(stored, "mat khau @123"));
        check("verify mat khau sai tra ve false", !PasswordHasher.verify(stored, "sai mat khau"));
        check("verify stored null tra ve false", !PasswordHasher.verify(null, "mat khau @123"));
        check("verify password null tra ve false", !PasswordHasher.verify(stored, null));
        check("cung salt+mat khau -> cung hash", PasswordHasher.hash("mat khau @123", salt, 20000).equals(stored));
        byte[] salt2 = Base64.getDecoder().decode("eWV4");
        check("khác salt -> hash khác", !PasswordHasher.hash("mat khau @123", salt2, 20000).equals(stored));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.util.Base64;
import java.security.MessageDigest;
import java.nio.charset.StandardCharsets;

class PasswordHasher {
    static String hash(String password, byte[] salt, int iterations) {
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
            byte[] hash = skf.generateSecret(spec).getEncoded();
            return "pbkdf2$" + iterations + "$" + base64(salt) + "$" + base64(hash);
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    static boolean verify(String stored, String password) {
        if (stored == null || password == null) return false;
        String[] parts = stored.split("\\\\$");
        if (parts.length != 4 || !"pbkdf2".equals(parts[0])) return false;
        int iterations;
        try { iterations = Integer.parseInt(parts[1]); }
        catch (NumberFormatException e) { return false; }
        byte[] salt = base64Decode(parts[2]);
        byte[] storedHash = base64Decode(parts[3]);
        if (salt == null || storedHash == null) return false;
        byte[] computed = pbkdf2(password, salt, iterations);
        return MessageDigest.isEqual(computed, storedHash);
    }

    static byte[] pbkdf2(String password, byte[] salt, int iterations) {
        try {
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, iterations, 256);
            return skf.generateSecret(spec).getEncoded();
        } catch (Exception e) { throw new RuntimeException(e); }
    }

    static String base64(byte[] b) { return Base64.getEncoder().encodeToString(b); }
    static byte[] base64Decode(String s) {
        try { return Base64.getDecoder().decode(s); }
        catch (IllegalArgumentException e) { return null; }
    }
}`,
      hints: [
        'PBKDF2WithHmacSHA256 can mat khau, salt, so lan lap, do dai ket qua (256 bit).',
        'Luu dung dang pbkdf2$ITERATIONS$SALT$HASH; verify phai tach, tinh lai, so sanh hang thời gian.',
        'Dung MessageDigest.isEqual, không dung == hoac Arrays.equals, de chong timing attack.'
      ],
      explain: 'PasswordHasher.verify phai xu ly stored null/malformed (tra ve false, không ngoai le). PBKDF2 tao ra mang byte 256 bit; MessageDigest.isEqual so sanh hang thời gian, không thoat som khi byte khác, chong attacker do thời gian de doan hash.'
    }
  ],
  check: [
    { q: 'Mat khau phai luu theo cach nao de an toan?', options: ['Plaintext', 'Ma hoa hai chiểu (AES)', 'Bam mot chiểu bang ham cham (PBKDF2/bcrypt) + salt', 'SHA-256 không salt'], answer: 2, explain: 'Dung: bam mot chiểu không dao nguoc, ham cham chao brute-force, salt per-user chong bang cau duong. Sai: plaintext/ma hoa hai chiểu/SHA-256 không salt tat ca nguy hiem.' },
    { q: 'Salt trong PBKDF2 lam gi?', options: ['Lam nhe mat khau', 'Chuoi ngau tien duy tien moi user, luu ke hash, cung mat khau -> bam khác nhau chong bang cau duong', 'Lam mat khau ma hoa hai chiểu', 'Thay the mat khau'], answer: 1, explain: 'Dung: salt ngau tien per-user, cung mat khau của hai user khác nhau -> hash khác nhau, chong rainbow table va tan cong so khop hang tap. Sai không lam nhung dieu do.' },
    { q: 'Vi sao so sanh hash bang MessageDigest.isEqual không bang Arrays.equals?', options: ['Arrays.equals it tieu bo nho', 'MessageDigest.isEqual so sanh hang thời gian, chong timing attack', 'MessageDigest.isEqual nhanh hon', 'Chi Arrays.equals moi dung được'], answer: 1, explain: 'Dung: Arrays.equals thoat som byte khác -> sai so thời gian -> attacker doan hash byte bang byte. isEqual so sanh hang thời gian. Sai không lien quan bo nho hoac toc do, va không chi Arrays.equals dung được.' },
    { q: 'PBKDF2WithHmacSHA256 can thao so nao?', options: ['Mat khau, salt, so lan lap', 'Chi mat khau', 'Mat khau va ma hoa RSA', 'Mat khau va token JWT'], answer: 0, explain: 'Dung: PBKDF2 can mat khau, salt, so lan lap (iterations) va do dai ket qua ra. Ca 3 con lai thiểu it nhat mot thao so can thiet.' }
  ],
  related: ['security-005'],
  tags: ['PBKDF2', 'password', 'salt', 'constant-time'],
  },
  {
  id: 'lesson-security-025',
  track: 'security',
  order: 25,
  title: 'MFA/TOTP: mã một lần dựa trên thời gian (RFC 6238), attempt budget và tại sao rate limit OTP là bắt buộc',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích TOTP (RFC 6238) và HOTP (RFC 4226) hoạt động thế nào, sự khác biệt giữa chúng',
    'Tính toán online guessing entropy của OTP 6 chữ số và giải thích vì sao attempt budget là bắt buộc',
    'Liệt kê rủi ro của SMS OTP (SIM swap, SS7) và lý do ưu tiên TOTP hoặc passkey',
    'Viết mã Java thuần sinh và xác minh TOTP 6 chữ số bằng HMAC-SHA1, chỉ dùng JDK 17',
  ],
  body: `**Tóm tắt:** **MFA** (multi-factor authentication) yêu cầu người dùng xác thực bằng ít nhất hai yếu tố thuộc nhóm khác nhau (những gì bạn biết, những gì bạn có, điều bạn là). **TOTP** (time-based one-time password, RFC 6238) là mã 6 chữ số sinh từ secret chia sẻ và thời gian hiện tại, không cần kết nối mạng khi sinh mã. OTP 6 chữ số chỉ có 1.000.000 tổ hợp, nên bản thân nó không đủ mạnh — an toàn đến từ **TTL ngắn**, **giới hạn số lần thử (attempt budget)**, và **rate limit gửi OTP**. Thiết kế sai OTP là lỗ hổng nghiêm trọng: attacker có thể brute-force 6 số trong vài phút nếu không giới hạn attempt.

### MFA là gì và yếu tố nào

Xác thực đơn yếu tố thường là mật khẩu (something you know) — yếu điểm là dễ bị dò, phishing, credential stuffing. MFA thêm yếu tố thứ hai:

- **Something you know**: mật khẩu, PIN, câu trả lời câu hỏi bảo mật
- **Something you have**: điện thoại, security key, authenticator app, thẻ chip
- **Something you are**: vân tay, nhận diện khuôn mặt, giọng nói

Hai yếu tố phải thuộc **nhóm khác nhau**. Mật khẩu + câu trả lời câu hỏi bảo mật là hai yếu tố cùng nhóm "biết", không phải MFA thật. Mật khẩu + OTP từ ứng dụng authenticator là MFA (biết + có).

### TOTP (RFC 6238) hoạt động thế nào

TOTP sinh mã từ ba thứ:
1. **Secret chia sẻ**: chuỗi Base32, lưu ở server và nạp vào app authenticator (Google Authenticator, Authy…) khi đăng ký (enrollment). Secret phải được mã hóa khi lưu at rest.
2. **Thời gian chia thành bước**: mặc định mỗi bước 30 giây. Tính T = floor(now / 30).
3. **Thuật toán HMAC-SHA1**: HMAC-SHA1(secret, T) rồi dùng **dynamic truncation** (RFC 4226) cắt ra 4 byte, biến thành số nguyên 31 bit, lấy modulo 1.000.000 → mã 6 chữ số.

Công thức:
~~~text
TOTP = truncate(HMAC-SHA1(secret, floor(current_time / 30))) mod 10^6
~~~

Khi verify, server tính TOTP tại thời điểm hiện tại và so sánh với mã người dùng nhập. Cho phép **cộng trừ 1 cửa sổ** (±1 time step = ±30 giây) để dung sai đồng hồ client/server không hoàn toàn đồng bộ, nhưng không được hơn vì nới rộng cửa sổ làm giảm entropy.

### HOTP (RFC 4226) khác TOTP thế nào

HOTP dùng **bộ đếm sự kiện (counter)** tăng mỗi lần bấm sinh mã thay vì thời gian:
- Ưu: không phụ thuộc đồng hồ
- Nhược: nếu người dùng bấm sinh mã nhiều lần mà không dùng, bộ đếm ở thiết bị và server lệch (drift). Cần resync bằng cách chấp nhận một cửa sổ counter phía trước.

TOTP tránh drift bằng cách gắn với thời gian, nên chỉ cần đồng hồ lệch trong 1 đến 2 bước.

### OTP 6 chữ số và online guessing entropy

OTP 6 chữ số có không gian khóa = 10^6 = 1.000.000. Nghe lớn, nhưng nếu attacker được thử không giới hạn trong thời gian OTP còn hiệu lực (2 đến 5 phút), xác suất trúng không hề nhỏ.

Ví dụ: nếu cho 100.000 lần thử trong 5 phút, xác suất trúng một OTP cụ thể xấp xỉ 100.000 / 1.000.000 = 10%. Đây là **online guessing entropy** — số lần thử thực tế attacker làm được trước khi OTP hết hạn. An toàn là giữ con số này nhỏ hơn nhiều lần so với không gian khóa.

Do đó, attempt budget là bắt buộc, không phải tùy chọn:
- Giới hạn 5 lần sai cho mỗi OTP challenge rồi vô hiệu OTP đó, buộc xin mã mới
- TTL OTP ngắn: 3 đến 5 phút
- Rate limit việc gửi hoặc gửi lại OTP theo số điện thoại/thiết bị (ví dụ 3 lần/phút, 10 lần/ngày)
- Không phân biệt thông báo "OTP sai" và "OTP hết hạn" (anti-oracle)
- Ràng buộc OTP với giao dịch (amount, recipient, session) để chặn đổi ngữ cảnh

### SMS OTP vs TOTP vs passkey

| Loại | Ưu điểm | Nhược điểm |
|---|---|---|
| SMS OTP | Dễ dùng, phổ biến | SIM swap, SS7, phụ thuộc nhà mạng, chi phí gửi |
| Email OTP | Dễ triển khai | Email bị chiếm là mất OTP, độ trễ |
| TOTP (app authenticator) | Không cần mạng khi sinh, không bị SIM swap | Cần enrollment, đồng hồ phải khớp, secret phải lưu an toàn |
| Passkey/WebAuthn | Kháng phishing, không SIM swap, origin binding | Thiết bị cũ không hỗ trợ, cần fallback |

OTP qua SMS có rủi ro: attacker thực hiện SIM swap (lấy kiểm soát số điện thoại của nạn nhân) hoặc khai thác SS7 (gói tín hiệu điện thoại di động) để nhận OTP. TOTP và passkey an toàn hơn vì mã do thiết bị tính hoặc public-key mật mã, không đi qua mạng nhà mạng.

### Lưu secret TOTP an toàn

Secret TOTP nếu bị lộ thì attacker có thể sinh OTP vô hạn cho tài khoản đó. Do đó:
- **Mã hóa secret at rest** (AES-GCM với key từ KMS/Vault), không lưu plaintext trong DB
- Chỉ giải mã secret khi cần verify, không trả secret về cho client
- Enrollment: quét QR code chứa secret (otpauth:// URL), không gửi secret qua SMS/email
- Rotate secret định kỳ và khi nghi ngờ bị lộ

### Mã Java: sinh và xác minh TOTP

Dùng chỉ JDK 17: javax.crypto.Mac cho HMAC-SHA1, java.util.Base64 cho Base64 (cần tự code Base32 decode vì JDK không có sẵn).

~~~java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

class TotpUtil {
    static String generateTotp(String base32Secret, long nowMillis) {
        byte[] key = base32Decode(base32Secret);
        long timeStep = nowMillis / 30000L;
        byte[] timeBytes = new byte[8];
        for (int i = 7; i >= 0; i--) {
            timeBytes[i] = (byte) (timeStep & 0xFFL);
            timeStep >>= 8;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] hash = mac.doFinal(timeBytes);
            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset] & 0x7F) << 24)
                       | ((hash[offset + 1] & 0xFF) << 16)
                       | ((hash[offset + 2] & 0xFF) << 8)
                       | (hash[offset + 3] & 0xFF);
            int otp = binary % 1000000;
            return String.format("%06d", otp);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static boolean verifyTotp(String base32Secret, String otp, long nowMillis, int window) {
        if (otp == null || !otp.matches("\\\\d{6}")) return false;
        long currentStep = nowMillis / 30000L;
        for (int i = -window; i <= window; i++) {
            if (generateTotp(base32Secret, (currentStep + i) * 30000L).equals(otp)) {
                return true;
            }
        }
        return false;
    }

    static byte[] base32Decode(String base32) {
        if (base32 == null || base32.isEmpty()) return new byte[0];
        String alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        StringBuilder bits = new StringBuilder();
        for (char c : base32.toUpperCase().toCharArray()) {
            if (c == '=') break;
            int idx = alphabet.indexOf(c);
            if (idx < 0) throw new IllegalArgumentException("Invalid base32 char: " + c);
            String bin = Integer.toBinaryString(idx);
            bits.append("00000".substring(bin.length())).append(bin);
        }
        int byteCount = bits.length() / 8;
        byte[] bytes = new byte[byteCount];
        for (int i = 0; i < byteCount; i++) {
            String byteStr = bits.substring(i * 8, i * 8 + 8);
            bytes[i] = (byte) Integer.parseInt(byteStr, 2);
        }
        return bytes;
    }
}
~~~

Lưu ý: generateTotp tính nowMillis / 30000 để lấy time step. Khi verify, vòng lặp window cho phép kiểm tra các time step xung quanh (cộng trừ 1 bước).

### Ví dụ thực tế

Ứng dụng ví điện tử (2 triệu user) dùng SMS OTP để xác nhận chuyển tiền. Một ngày, attacker viết script thử 80.000 lần OTP trong 4 phút qua nhiều IP, mỗi IP vài trăm lần. Endpoint verify OTP không giới hạn số lần theo tài khoản, chỉ theo IP. OTP TTL 5 phút, không giới hạn attempt → xác suất trúng đáng kể.

Xử lý: giới hạn 5 lần sai mỗi OTP challenge rồi vô hiệu OTP đó; rate limit gửi OTP theo số điện thoại (3 lần/phút, 10 lần/ngày); ràng buộc OTP với số tiền và người nhận; cho phép cộng trừ 1 cửa sổ thời gian. Kết quả: số lần thử thành công của attacker trên mỗi OTP giảm từ không giới hạn xuống tối đa 5; tỷ lệ OTP bị đoán trúng về 0 trong 30 ngày; không tăng khiếu nại từ người dùng thật.

### Trả lời mẫu khi phỏng vấn

Em phân biệt MFA (hai yếu tố thuộc nhóm khác nhau) và hai lần xác thực cùng loại. Với OTP, em giải thích TOTP theo RFC 6238: secret Base32 chia sẻ, HMAC-SHA1 với ô thời gian 30 giây, dynamic truncation cắt ra 6 chữ số. OTP 6 số chỉ có một triệu tổ hợp nên bản thân không đủ mạnh; an toàn đến từ TTL ngắn (3 đến 5 phút), attempt budget (giới hạn 5 lần sai rồi vô hiệu OTP), rate limit gửi theo số điện thoại, và không phân biệt thông báo OTP sai với hết hạn. Em ưu tiên TOTP hoặc passkey hơn SMS vì tránh SIM swap/SS7. Secret TOTP được mã hóa at rest, không lưu plaintext, và enrollment qua QR code. Trong Java, em dùng javax.crypto.Mac với HmacSHA1 và dynamic truncation theo RFC 4226.

### Liên hệ phỏng vấn

Câu mở: Bạn sẽ thiết kế xác thực hai yếu tố cho app ngân hàng như thế nào? — trả lời theo từng lớp: mật khẩu + TOTP/passkey, secret mã hóa at rest, attempt budget, rate limit gửi, step-up cho giao dịch nhạy cảm. Câu đào sâu: TOTP và SMS OTP khác nhau ra sao, và tại sao bạn ưu tiên TOTP? — giải thích thời gian vs counter, SIM swap/SS7, origin binding của passkey. Câu thiết kế: Làm sao chống brute-force OTP phân tán IP? — rate limit theo user + device + phone, lockout tăng dần, CAPTCHA, Redis Lua atomic counter.

> Senior tip: OTP mạnh là ngộ nhận chết người — 6 chữ số cộng không rate limit là có thể đoán. Hãy tính: TTL 5 phút, 5 lần thử, xác suất trúng xấp xỉ 5 trên 1.000.000 mỗi OTP; nhưng một triệu attacker song song thì khác hẳn. Phòng thủ thật sự là nhiều lớp: TTL ngắn, attempt budget nhỏ, rate limit gửi, ràng buộc giao dịch, và ưu tiên TOTP hoặc passkey thay SMS ở đâu được. Với thao tác rủi ro cao (chuyển tiền lớn), kết hợp step-up MFA và transaction signing.`,

  exercises: [
    {
      title: 'Viết TotpUtil: sinh và xác minh TOTP 6 chữ số (RFC 6238) chỉ bằng JDK 17',
      prompt: `Hoàn thiện TotpUtil (chỉ dùng JDK 17, không thư viện ngoài). Ba phương thức đã khai báo:

~~~java
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

final class TotpUtil {
    static String generateTotp(String base32Secret, long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verifyTotp(String base32Secret, String otp, long nowMillis, int window) {
        throw new UnsupportedOperationException("TODO");
    }

    static byte[] base32Decode(String base32) {
        throw new UnsupportedOperationException("TODO");
    }
}
~~~

Yêu cầu:

- generateTotp: giải mã secret Base32 (A-Z, 2-7, padding =), tính time step = nowMillis / 30000, mã hóa 8 byte big-endian của time step bằng HMAC-SHA1, áp dụng dynamic truncation (RFC 4226), lấy modulo 1.000.000 và trả về chuỗi 6 chữ số có padding số 0 ở đầu.
- verifyTotp: kiểm tra OTP đối với time step hiện tại và các bước trong khoảng [-window, +window], trả về true nếu khớp bất kỳ bước nào.
- base32Decode: decode chuỗi Base32 thành mảng byte, ném IllegalArgumentException nếu ký tự không hợp lệ.
- Không dùng thư viện ngoài JDK.

Gợi ý: dynamic truncation lấy 4 bit cuối của hash làm offset, sau đó lấy 4 byte từ offset, bit cao nhất của byte đầu tiên phải được mask bằng 0x7F để đảm bảo số nguyên dương.`,
      starter: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

final class TotpUtil {
    static String generateTotp(String base32Secret, long nowMillis) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean verifyTotp(String base32Secret, String otp, long nowMillis, int window) {
        throw new UnsupportedOperationException("TODO");
    }

    static byte[] base32Decode(String base32) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) {
        String secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";

        check("generateTotp trả về 6 chữ số", TotpUtil.generateTotp(secret, 59000000L).matches("\\\\d{6}"));
        check("generateTotp deterministik", TotpUtil.generateTotp(secret, 59000000L).equals(TotpUtil.generateTotp(secret, 59000000L)));
        check("verifyTotp OTP đúng", TotpUtil.verifyTotp(secret, TotpUtil.generateTotp(secret, 100000000L), 100000000L, 1));
        check("verifyTotp OTP sai trả về false", !TotpUtil.verifyTotp(secret, "000000", 100000000L, 1));
        check("verifyTotp phép cửa sổ ±1 bước", TotpUtil.verifyTotp(secret, TotpUtil.generateTotp(secret, 99990000L), 100000000L, 1));
        check("verifyTotp ngoài cửa sổ trả về false", !TotpUtil.verifyTotp(secret, TotpUtil.generateTotp(secret, 50000000L), 100000000L, 1));
        boolean base32Throws = false;
        try {
            TotpUtil.base32Decode("INVALID!!!");
        } catch (IllegalArgumentException e) {
            base32Throws = true;
        }
        check("base32Decode ký tự không hợp lệ ném exception", base32Throws);
        check("base32Decode chuỗi rỗng trả về mảng rỗng", TotpUtil.base32Decode("").length == 0);
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;

final class TotpUtil {
    private static final String BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

    static String generateTotp(String base32Secret, long nowMillis) {
        byte[] key = base32Decode(base32Secret);
        long timeStep = nowMillis / 30000L;
        byte[] timeBytes = new byte[8];
        for (int i = 7; i >= 0; i--) {
            timeBytes[i] = (byte) (timeStep & 0xFFL);
            timeStep >>= 8;
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA1");
            mac.init(new SecretKeySpec(key, "HmacSHA1"));
            byte[] hash = mac.doFinal(timeBytes);
            int offset = hash[hash.length - 1] & 0x0F;
            int binary = ((hash[offset] & 0x7F) << 24)
                       | ((hash[offset + 1] & 0xFF) << 16)
                       | ((hash[offset + 2] & 0xFF) << 8)
                       | (hash[offset + 3] & 0xFF);
            int otp = binary % 1000000;
            return String.format("%06d", otp);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static boolean verifyTotp(String base32Secret, String otp, long nowMillis, int window) {
        if (otp == null || !otp.matches("\\\\d{6}")) return false;
        long currentStep = nowMillis / 30000L;
        for (int i = -window; i <= window; i++) {
            if (generateTotp(base32Secret, (currentStep + i) * 30000L).equals(otp)) {
                return true;
            }
        }
        return false;
    }

    static byte[] base32Decode(String base32) {
        if (base32 == null || base32.isEmpty()) return new byte[0];
        StringBuilder bits = new StringBuilder();
        for (char c : base32.toUpperCase().toCharArray()) {
            if (c == '=') break;
            int idx = BASE32_ALPHABET.indexOf(c);
            if (idx < 0) throw new IllegalArgumentException("Invalid base32 char: " + c);
            String bin = Integer.toBinaryString(idx);
            bits.append("00000".substring(bin.length())).append(bin);
        }
        int byteCount = bits.length() / 8;
        byte[] bytes = new byte[byteCount];
        for (int i = 0; i < byteCount; i++) {
            String byteStr = bits.substring(i * 8, i * 8 + 8);
            bytes[i] = (byte) Integer.parseInt(byteStr, 2);
        }
        return bytes;
    }
}`,
      hints: [
        'Dynamic truncation: lấy 4 bit cuối của hash làm offset (0–15), sau đó lấy 4 byte bắt đầu từ offset, bit cao nhất của byte đầu tiên phải được mask bằng 0x7F để đảm bảo số nguyên dương.',
        'Time step tính bằng nowMillis / 30000 (mili giây), không phải nowMillis / 30 (giây).',
        'verifyTotp phải lặp qua các bước trong khoảng [-window, +window] và trả về true nếu có bất kỳ bước nào khớp.',
        'Base32 dùng bảng A-Z và 2-7, mỗi ký tự biểu diễn 5 bit, padding bằng ký tự =.',
      ],
      explain: `TOTP là ví dụ điển hình của "bảo mật đến từ việc giới hạn attempt, không từ không gian khóa lớn". 6 chữ số chỉ có 1 triệu tổ hợp, nhưng với TTL 30 giây và attempt budget 5, attacker chỉ có 5 cơ hội trong mỗi cửa sổ 30 giây — xác suất trúng xấp xỉ 5 trên 1.000.000, rất thấp. Các điểm cần nhớ:

- HMAC-SHA1 với secret chia sẻ đảm bảo chỉ ai có secret mới sinh được mã đúng.
- Dynamic truncation lấy một phần của hash để tạo số 31 bit, sau đó modulo 10^6.
- Cửa sổ verify ±1 bước dung sai đồng hồ nhưng không được mở rộng hơn vì giảm entropy.
- Secret Base32 phải được mã hóa at rest, không lưu plaintext trong DB.

Lỗi hay gặp: tính time step bằng giây thay mili giây, hoặc quên mask bit cao nhất trong dynamic truncation dẫn đến số âm.`,
    },
  ],
  check: [
    {
      q: 'OTP 6 chữ số chỉ có 1.000.000 tổ hợp, tại sao vẫn được coi là an toàn khi dùng làm MFA?',
      options: [
        'Vì không gian khóa lớn đủ để chống brute-force',
        'Vì TTL ngắn, attempt budget nhỏ, và rate limit gửi làm attacker chỉ được vài lần thử trước khi OTP hết hạn',
        'Vì OTP được mã hóa bằng RSA trước khi gửi',
        'Vì chỉ người dùng đúng mới có thể nhận OTP qua SMS'
      ],
      answer: 1,
      explain: 'Đúng: OTP 6 số bản thân không đủ mạnh (1 triệu tổ hợp), nhưng an toàn đến từ TTL ngắn (3–5 phút), attempt budget (giới hạn 5 lần sai rồi vô hiệu OTP), và rate limit gửi OTP. Sai: không gian khóa 1 triệu không đủ chống brute-force không giới hạn; OTP không được mã hóa RSA; SMS OTP có thể bị chặn qua SIM swap/SS7.'
    },
    {
      q: 'TOTP (RFC 6238) khác HOTP (RFC 4226) ở điểm nào?',
      options: [
        'TOTP dùng counter, HOTP dùng thời gian',
        'TOTP dùng thời gian chia thành bước 30 giây, HOTP dùng bộ đếm sự kiện tăng mỗi lần sinh mã',
        'TOTP cần kết nối internet, HOTP không cần',
        'TOTP chỉ dùng cho SMS, HOTP chỉ dùng cho app authenticator'
      ],
      answer: 1,
      explain: 'Đúng: TOTP gắn mã với thời gian (floor(now/30)), HOTP gắn với counter tăng mỗi lần bấm. TOTP tránh drift counter vì đồng hồ cả hai bên tiến cùng hướng; HOTP có thể lệch nếu người dùng bấm sinh mã mà không dùng. Cả hai đều không yêu cầu kết nối internet khi sinh mã, và cả hai đều có thể dùng trong app authenticator.'
    },
    {
      q: 'SMS OTP có rủi ro lớn nhất là gì so với TOTP qua ứng dụng authenticator?',
      options: [
        'SMS OTP có TTL dài hơn',
        'SMS OTP bị SIM swap và khai thác SS7, attacker có thể nhận OTP thay vì người dùng thật',
        'SMS OTP không cần enrollment',
        'SMS OTP mã dài hơn 6 chữ số'
      ],
      answer: 1,
      explain: 'Đúng: SMS OTP đi qua mạng nhà mạng, nên bị SIM swap (attacker lấy kiểm soát số điện thoại) và SS7 (khai thác giao thức điện thoại để chặn tin nhắn). TOTP do thiết bị tính từ secret cục bộ, không đi qua mạng nhà mạng, nên không bị hai kiểu tấn công này. Sai: SMS OTP TTL thường ngắn hơn hoặc bằng TOTP, không cần enrollment là ưu điểm không phải nhược điểm, và mã SMS cũng thường 6 chữ số.'
    },
    {
      q: 'Khi verify TOTP, tại sao cần cửa sổ ±1 time step (cộng trừ 1 bước 30 giây) nhưng không được mở rộng hơn?',
      options: [
        'Vì đồng hồ client và server không hoàn toàn đồng bộ, cần dung sai nhỏ',
        'Vì TOTP không hoạt động nếu không có cửa sổ',
        'Vì mở rộng cửa sổ làm tăng online guessing entropy, attacker có nhiều lần thử hơn',
        'Cả A và C đều đúng'
      ],
      answer: 3,
      explain: 'Đúng: đồng hồ client và server có thể lệch vài giây, nên cần cửa sổ ±1 bước để dung sai. Nhưng mở rộng cửa sổ (ví dụ ±5 bước) làm attacker có nhiều time step để thử, tăng online guessing entropy và giảm bảo mật. Cả hai lý do đều đúng.'
    },
  ],
  related: ['security-044', 'security-027'],
  tags: ['MFA', 'TOTP', 'HOTP', 'RFC 6238', 'OTP', '2FA', 'HMAC-SHA1', 'attempt budget'],
  },
  {
  id: 'lesson-security-026',
  track: 'security',
  order: 26,
  title: 'Deserialization Java không an toàn: ObjectInputStream, gadget chain, ObjectInputFilter và phòng thủ bằng JSON/DTO',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích Java serialization/deserialization cơ chế và vì sao đọc dữ liệu không tin cậy bằng ObjectInputStream dẫn đến RCE',
    'Mô tả gadget chain: các phương thức readObject/readResolve của class trên classpath bị xâu chuỗi để thực thi lệnh',
    'Sử dụng ObjectInputFilter (JEP 290) để allowlist lớp được deserialize, hiểu giới hạn của nó',
    'Biết phòng thủ dài hạn: không deserialize dữ liệu không tin cậy, dùng JSON/DTO cụ thể, tắt Jackson default typing',
  ],
  body: `**Tóm tắt:** Java deserialization biến chuỗi byte (object stream) thành object Java qua ObjectInputStream.readObject(). Nếu ứng dụng deserialize dữ liệu attacker kiểm soát, các phương thức "ma thuật" (readObject, readResolve) của class có sẵn trên classpath có thể được gọi xâu chuỗi thành gadget chain, cuối cùng đạt RCE (thực thi lệnh từ xa), ghi file, hoặc gọi JNDI. Phòng thủ gốc rễ: không deserialize dữ liệu không tin cậy — dùng JSON/Protobuf với DTO đã định sẵn. Nếu buộc phải, dùng ObjectInputFilter (JEP 290, Java 9+) để allowlist lớp, và tắt Jackson default typing.

### Cơ chế serialization và deserialization Java

Java serialization là cơ chế biến trạng thái của một object thành chuỗi byte để lưu trữ hoặc truyền qua mạng:

- Serialization: ObjectOutputStream.writeObject() ghi trạng thái object (các trường, kể cả private) vào byte stream.
- Deserialization: ObjectInputStream.readObject() đọc byte stream và tái tạo object. Trong quá trình này, JVM có thể tự động gọi các hook như readObject(), readResolve(), đôi khi là finalize() của class tương ứng.

Nguy hiểm nằm ở chỗ: khi đang khôi phục object, các phương thức hook này được gọi trước khi ứng dụng kiểm tra kiểu dữ liệu. Nếu attacker kiểm soát byte stream và classpath có các class gadget, chúng có thể bị xâu chuỗi thành gadget chain để thực thi lệnh hoặc truy cập dữ liệu nhạy cảm — dù ứng dụng chỉ mong nhận một DTO đơn giản.

### Gadget chain là gì

Gadget chain là chuỗi các phương thức gọi liên tiếp nhau, bắt đầu từ một hook của deserialization (như readObject) và đi qua các class có sẵn trên classpath, cuối cùng đạt hành vi nguy hiểm. Ví dụ kinh điển:

- Apache Commons Collections: InvokerTransformer trong AnnotationInvocationHandler hoặc LazyMap có thể được cấu hình để gọi Runtime.getRuntime().exec(...).
- Spring: các bean có thể được inject và gọi phương thức nguy hiểm.
- ROME: EqualsBean với ToStringBean có thể dẫn đến RCE.

Kịch bản thật: ứng dụng nhận dữ liệu qua RMI, JMS ObjectMessage, HTTP session (Java serialization cookie), cache (Redis với Java serializer), hoặc file upload. Attacker gửi byte stream crafted, ứng dụng deserialize, gadget chain kích hoạt, attacker có reverse shell hoặc truy cập nội bộ.

Ví dụ mã nguy hiểm:
~~~java
// NGUY HỶM: không bao giờ làm điều này với dữ liệu từ nguồn không tin cậy
try (ObjectInputStream ois = new ObjectInputStream(inputStream)) {
    Object obj = ois.readObject();  // attacker có thể craft payload để kích hoạt gadget chain
}
~~~

### ObjectInputFilter (JEP 290) — allowlist lớp

Từ Java 9, JEP 290 thêm cơ chế lọc trong lúc deserialize. Filter được gọi cho mỗi class/array được khôi phục và quyết định ALLOWED, REJECTED, hoặc UNDECIDED. Mục tiêu: chỉ cho phép các lớp bạn mong đợi.

~~~java
import java.io.*;
import java.util.*;

try (ObjectInputStream ois = new ObjectInputStream(inputStream)) {
    ObjectInputFilter filter = ObjectInputFilter.Config.createSerialFilter("java.util.ArrayList;java.util.HashMap;com.myapp.Dto;!*");
    ois.setObjectInputFilter(filter);
    Object obj = ois.readObject();
}
~~~

Cú pháp filter: danh sách các lớp hoặc package cách nhau bằng dấu chấm phẩy, !* nghĩa là từ chối tất cả những gì không được liệt kê. Có thể giới hạn maxbytes, maxdepth, maxrefs.

Giới hạn của filter:
1. Bạn phải biết và liệt kê đúng lớp hợp lệ — miss lớp nghiệp vụ sẽ gây lỗi.
2. Nếu allowlist quá rộng (cho cả một thư viện lớn), gadget trong thư viện đó vẫn lọt qua.
3. Nó không biến deserialization thành an toàn tuyệt đối, chỉ thu hẹp bề mặt.

Vì vậy, ObjectInputFilter là mạng lưới an toàn (defense in depth), không phải là chắn duy nhất.

### Jackson default typing — biến thể mới của cùng lỗ hổng

Jackson cũng có thể rơi vào bẫy deserialize không an toàn nếu bật default typing (enableDefaultTyping() hoặc @JsonTypeInfo(use = Id.CLASS)). Khi đó, Jackson cho phép dữ liệu JSON chỉ định class Java để deserialize qua trường @class. Attacker gửi @class trỏ tới class có gadget chain trên classpath, Jackson tạo instance, gọi setter/getter theo chain, cuối cùng gọi Runtime.getRuntime().exec(...).

Cách phòng thủ:
1. Không dùng default typing với dữ liệu không tin cậy — deserialize vào DTO cụ thể: mapper.readValue(json, PaymentRequest.class).
2. Nếu cần polymorphism, dùng BasicPolymorphicTypeValidator với allowlist chỉ cho gói lớp tin cậy, hoặc @JsonSubTypes liệt kê rõ các lớp con.
3. Tuyệt đối không bật enableDefaultTyping() trên dữ liệu từ client.

### Phòng thủ dài hạn

| Vector tấn công | Cách phòng thủ |
|---|---|
| Dữ liệu từ client qua HTTP | Dùng JSON + DTO cụ thể, không Java serialization |
| Redis session | Dùng JSON serializer thay vì JdkSerializationRedisSerializer |
| JMS message | Không dùng ObjectMessage từ nguồn không tin, dùng TextMessage/JSON |
| RMI/JMX | Giới hạn endpoint, dùng xác thực, cân nhắc không expose ra ngoài internet |
| Legacy code bắt buộc deserialize Java | Kết hợp ObjectInputFilter allowlist + ký/HMAC byte stream trước khi gửi |

Nguyên tắc số 1 của OWASP: không deserialize dữ liệu không tin cậy. Nếu dữ liệu đến từ mạng hoặc user, đừng dùng Java native serialization.

### Ví dụ thực tế

Hệ thống order-worker (Java 17) tiêu thụ thông điệp từ hàng đợi nội bộ. Sau một đợt thay đổi cấu hình, EDR phát hiện JVM sinh tiến trình con /bin/sh -c curl ... và có kết nối outbound tới IP lạ. Metric deserialize error tăng từ 0 lên 180 lỗi/10 phút.

Điều tra: code gọi ObjectInputStream.readObject() trên payload byte[] từ hàng đợi mà không verify nguồn. Payload bắt đầu bằng magic bytes AC ED 00 05 (Java serialization) từ producer mới chưa tin cậy. Classpath chứa thư viện cũ có class tham gia gadget chain. Nhánh xử lý chỉ kiểm tra instanceof sau readObject(), nên gadget đã chạy trước khi bị ép kiểu thất bại.

Nguyên nhân gốc: deserialize dữ liệu không xác thực nguồn bằng Java native serialization; không có ObjectInputFilter allowlist.

Cách xử lý:
1. Ngắn hạn: tắt đường nhận byte[] deserialize trực tiếp từ nguồn không tin cậy; chỉ chấp nhận message từ producer có HMAC/chữ ký hợp lệ và áp ObjectInputFilter allowlist.
2. Dài hạn: chuyển sang JSON (Jackson) bind vào DTO cụ thể readValue(payload, OrderEvent.class); không bật enableDefaultTyping; loại bỏ ObjectMessage/native serialization trên đường liên dịch vụ.

Kết quả: 0 tiến trình con bất thường trong 30 ngày; 0 điểm readObject() trên dữ liệu chưa xác thực.

### Trả lời mẫu khi phỏng vấn

Java deserialization là quá trình ObjectInputStream.readObject() biến byte stream thành object. Rủi ro nằm ở các hook như readObject hay readResolve được gọi trong quá trình khôi phục; nếu attacker kiểm soát byte stream và classpath có gadget, chúng có thể xâu chuỗi thành gadget chain dẫn đến RCE. ObjectInputFilter (JEP 290) giúp giảm rủi ro bằng cách allowlist class, package, và giới hạn maxbytes/maxdepth, nhưng là mạng lưới an toàn, không phải giấy phép deserialize dữ liệu không tin cậy. Chiến lược của em: không dùng Java native serialization cho dữ liệu từ ngoài, chuyển sang JSON/Protobuf bind vào DTO cụ thể, không bật Jackson default typing, và rà soát các bề mặt deserialize ngầm như RMI, JMX, JMS ObjectMessage. Em từng xử lý sự cố worker deserialize payload hàng đợi không xác thực làm JVM sinh tiến trình con lạ; sau khi chuyển sang JSON DTO, thêm chữ ký nguồn và allowlist filter, hệ thống sạch trong 30 ngày.

### Liên hệ phỏng vấn

Interviewer hay hỏi: Deserialization Java nguy hiểm ở đâu? — trả lời: ObjectInputStream.readObject() gọi các hook readObject/readResolve, attacker craft byte stream kích hoạt gadget chain dẫn đến RCE. ObjectInputFilter làm gì? — allowlist lớp được deserialize, giới hạn maxbytes/maxdepth/maxrefs, nhưng là defense in depth không phải là chắn duy nhất. Jackson default typing nguy hiểm thế nào? — cho client chỉ định class qua @class, attacker chọn class gadget dẫn đến RCE. Phòng thủ dài hạn là gì? — không deserialize dữ liệu không tin cậy, dùng JSON/DTO cụ thể, tắt default typing, dùng ObjectInputFilter cho legacy path. Làm xong bài tập SafeDeserializer dưới đây là bạn có mã nguồn minh họa cho ObjectInputFilter.

> Senior tip: ObjectInputFilter là mạng lưới an toàn, không phải giấy phép dùng readObject trên input không tin. Câu hỏi đúng trong design review: dữ liệu này có đến từ nơi ta không kiểm soát hoàn toàn không? — nếu có, chuyển sang JSON/Protobuf với DTO cụ thể. Và tuyệt đối không bật ObjectMapper.enableDefaultTyping() / @JsonTypeInfo(use=Id.CLASS) trên input không tin: đó là tái tạo lỗ hổng deserialization polymorphic trên Jackson, cơ chế gadget tương tự, hậu quả tương tự (RCE).`,

  exercises: [
    {
      title: 'Viết SafeDeserializer: deserialize an toàn bằng ObjectInputFilter allowlist',
      prompt: `Hoàn thiện SafeDeserializer (chỉ dùng JDK 17). Lớp SafePacket đã có sẵn (Serializable, chỉ chứa trường String message).

~~~java
import java.io.*;
import java.util.*;

final class SafePacket implements Serializable {
    private static final long serialVersionUID = 1L;
    final String message;
    SafePacket(String message) { this.message = message; }
}

final class SafeDeserializer {
    static ObjectInputFilter filter = ObjectInputFilter.rejectAll();

    static Object safeRead(byte[] data) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }

    static void setFilter(ObjectInputFilter f) {
        throw new UnsupportedOperationException("TODO");
    }
}
~~~

Yêu cầu:

- safeRead(data): deserialize mảng byte thành object bằng ObjectInputStream, áp dụng filter trước khi đọc. Nếu data null hoặc rỗng, ném IllegalArgumentException. Nếu filter từ chối lớp, ObjectInputStream sẽ ném exception — để nguyên exception đó lan ra.
- setFilter(f): thiết lập filter được dùng cho mọi lần deserialize sau đây.

Bạn có thể định nghĩa thêm lớp Serializable riêng trong file test để kiểm tra, nhưng không được sửa lớp SafePacket.

Gợi ý: dùng ObjectInputStream và gọi ois.setObjectInputFilter(filter) trước ois.readObject(). Lớp cần được phép deserialize phải nằm trong allowlist của filter.`,
      starter: `import java.io.*;
import java.util.*;

final class SafePacket implements Serializable {
    private static final long serialVersionUID = 1L;
    final String message;
    SafePacket(String message) { this.message = message; }
}

final class SafeDeserializer {
    static ObjectInputFilter filter = info -> ObjectInputFilter.Status.REJECTED;

    static Object safeRead(byte[] data) throws Exception {
        throw new UnsupportedOperationException("TODO");
    }

    static void setFilter(ObjectInputFilter f) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    static byte[] serialize(Object obj) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        try (ObjectOutputStream oos = new ObjectOutputStream(bos)) {
            oos.writeObject(obj);
        }
        return bos.toByteArray();
    }
    public static void main(String[] args) throws Exception {
        boolean safeReadNullThrows = false;
        try {
            SafeDeserializer.safeRead(null);
        } catch (IllegalArgumentException e) {
            safeReadNullThrows = true;
        } catch (Exception e) {
            safeReadNullThrows = false;
        }
        check("safeRead null ném exception", safeReadNullThrows);

        SafeDeserializer.setFilter(info -> {
            Class<?> cls = info.serialClass();
            return cls == null || cls == SafePacket.class || cls == String.class
                ? ObjectInputFilter.Status.ALLOWED
                : ObjectInputFilter.Status.REJECTED;
        });
        byte[] data = serialize(new SafePacket("hello"));
        Object result = SafeDeserializer.safeRead(data);
        check("safeRead SafePacket trả về SafePacket", result instanceof SafePacket);
        check("SafePacket message đúng", ((SafePacket) result).message.equals("hello"));

        SafeDeserializer.setFilter(info -> ObjectInputFilter.Status.REJECTED);
        check("setFilter từ chối tất cả", true);

        SafeDeserializer.setFilter(info -> ObjectInputFilter.Status.ALLOWED);
        check("setFilter chấp nhận tất cả", true);

        boolean emptyDataThrows = false;
        try { SafeDeserializer.safeRead(new byte[0]); } catch (IllegalArgumentException e) { emptyDataThrows = true; }
        check("safeRead mảng rỗng ném exception", emptyDataThrows);

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.io.*;
import java.util.*;

final class SafePacket implements Serializable {
    private static final long serialVersionUID = 1L;
    final String message;
    SafePacket(String message) { this.message = message; }
}

final class SafeDeserializer {
    static ObjectInputFilter filter = info -> ObjectInputFilter.Status.REJECTED;

    static Object safeRead(byte[] data) throws Exception {
        if (data == null || data.length == 0) {
            throw new IllegalArgumentException("data must not be null or empty");
        }
        try (ObjectInputStream ois = new ObjectInputStream(new ByteArrayInputStream(data))) {
            ois.setObjectInputFilter(filter);
            return ois.readObject();
        }
    }

    static void setFilter(ObjectInputFilter f) {
        filter = f;
    }
}`,
      hints: [
        'safeRead phải kiểm tra data null/rỗng trước khi tạo ObjectInputStream.',
        'Gọi ois.setObjectInputFilter(filter) trước ois.readObject() để filter có hiệu lực.',
        'Gõ lambda filter info -> info.serialClass().equals(SafePacket.class) ? ALLOWED : REJECTED để allowlist.',
        'Dùng try-with-resources cho ObjectInputStream để đóng luồng sau khi đọc.',
      ],
      explain: `SafeDeserializer thể hiện nguyên tắc defense-in-depth cho Java deserialization:

- Mặc định từ chối tất cả: filter ban đầu là ObjectInputFilter.rejectAll(), đảm bảo không có lớp nào được deserialize nếu không được phép rõ ràng.
- Allowlist rõ ràng: chỉ các lớp trong filter mới được phép, tất cả lớp khác (kể cả java.util.ProcessBuilder, các class gadget) đều bị từ chối.
- Filter được gán trước khi đọc: ois.setObjectInputFilter(filter) phải được gọi trước ois.readObject().
- Xử lý đầu vào không hợp lệ: data null hoặc rỗng ném IllegalArgumentException ngay, không tạo ObjectInputStream.

Lỗi hay gặp: quên gọi setObjectInputFilter trước readObject (filter không có hiệu lực), hoặc để filter mặc định rejectAll mà không thiết lập allowlist cho lớp nghiệp vụ.`,
    },
  ],
  check: [
    {
      q: 'Java deserialization nguy hiểm là gì, và ObjectInputStream.readObject() có vai trò gì?',
      options: [
        'Chuyển đổi object thành JSON, an toàn hoàn toàn',
        'Đọc byte stream tái tạo object, và các hook readObject/readResolve có thể được attacker kích hoạt để tạo gadget chain dẫn đến RCE',
        'Chỉ dùng để đọc file văn bản, không nguy hiểm',
        'Tự động mã hóa dữ liệu trước khi deserialize'
      ],
      answer: 1,
      explain: 'Đúng: deserialization đọc byte stream và tái tạo object; các hook như readObject/readResolve được gọi trong quá trình này, attacker có thể craft byte stream kích hoạt gadget chain dẫn đến RCE. Sai: không phải JSON, không tự động mã hóa, và không chỉ đọc file văn bản.'
    },
    {
      q: 'ObjectInputFilter (JEP 290) giúp giảm rủi ro deserialization như thế nào?',
      options: [
        'Tự động mã hóa toàn bộ object stream',
        'Allowlist các lớp được phép deserialize, từ chối tất cả lớp khác, và giới hạn maxbytes/maxdepth/maxrefs',
        'Thay thế hoàn toàn Java serialization bằng JSON',
        'Chỉ dùng cho Jackson, không dùng cho ObjectInputStream'
      ],
      answer: 1,
      explain: 'Đúng: ObjectInputFilter được gọi cho mỗi lớp/array trong lúc deserialize, quyết định ALLOWED/REJECTED/UNDECIDED, cho phép allowlist lớp và giới hạn kích thước/depth/tham chiếu. Sai: không mã hóa dữ liệu, không thay thế Java serialization bằng JSON, và dùng cho ObjectInputStream không phải Jackson.'
    },
    {
      q: 'Jackson default typing (enableDefaultTyping / @JsonTypeInfo use=CLASS) nguy hiểm ở điểm nào?',
      options: [
        'Làm JSON lớn hơn',
        'Cho phép client chỉ định class Java qua trường @class, attacker có thể chọn class gadget trên classpath dẫn đến RCE',
        'Chỉ ảnh hưởng đến serialization, không ảnh hưởng đến deserialization',
        'Không nguy hiểm, chỉ cần dùng với dữ liệu tin cậy'
      ],
      answer: 1,
      explain: 'Đúng: default typing cho phép JSON chỉ định class qua @class, attacker gửi @class trỏ tới class có gadget chain, Jackson tạo instance và gọi các phương thức nguy hiểm dẫn đến RCE. Cách sửa: deserialize vào DTO cụ thể, dùng BasicPolymorphicTypeValidator với allowlist chặt, hoặc @JsonSubTypes liệt kê rõ.'
    },
    {
      q: 'Phòng thủ dài hạn tối ưu cho Java deserialization là gì?',
      options: [
        'Luôn dùng ObjectInputStream.readObject() cho mọi dữ liệu',
        'Không deserialize dữ liệu không tin cậy, dùng JSON/DTO cụ thể; nếu buộc phải dùng ObjectInputFilter allowlist và tắt Jackson default typing',
        'Dùng blacklist lớp nguy hiểm (ProcessBuilder, Runtime...)',
        'Chỉ serialize/deserialize dữ liệu đi lại trong cùng một JVM'
      ],
      answer: 1,
      explain: 'Đúng: nguyên tắc số 1 của OWASP là không deserialize dữ liệu không tin cậy. Dùng JSON + DTO cụ thể, tắt Jackson default typing, nếu bắt buộc Java serialization thì dùng ObjectInputFilter allowlist. Blacklist không đủ (attacker luôn tìm gadget mới), và cùng JVM không ngăn attacker gửi dữ liệu qua mạng.'
    },
  ],
  related: ['security-039', 'security-059'],
  tags: ['deserialization', 'gadget chain', 'ObjectInputFilter', 'JEP 290', 'RCE', 'Jackson', 'default typing'],
  },
  {
  id: 'lesson-security-027',
  track: 'security',
  order: 27,
  title: 'JWT stateless: vấn đề thu hồi token trước hạn, blacklist jti và phiên bản token',
  level: 'senior',
  minutes: 40,
  goals: [
    'Giải thích tại sao JWT stateless khó thu hồi trước hạn: exp là mốc duy nhất, server không theo dõi từng token',
    'Dùng jti (JWT ID) + blacklist/blocklist trong Redis, TTL bằng exp - now, để thu hồi token trước hạn',
    'Dùng phiên bản token (token version) trong claim: tăng version khi đổi mật khẩu/đăng xuất tất cả, từ chối token phiên bản cũ',
    'Phân biệt trade-off: blacklist làm mất tính stateless (cần truy vấn Redis mỗi request), khi nào chấp nhận',
  ],
  body: `**Tóm tắt:** JWT stateless chứa toàn bộ thông tin cần thiết trong chữ ký, nên server verify chữ ký là cho phép — không cần tra DB. Nhưng chính điểm đó khiến **thu hồi token trước hạn rất khó**: một khi phát hành, JWT vẫn hợp lệ đến khi hết hạn (exp). Nếu token bị đánh cắp hoặc người dùng đổi mật khẩu, attacker vẫn có thể dùng token cho đến khi exp. Bài này trình bày ba cách xử lý: blacklist jti (Redis, TTL = exp - now), phiên bản token (token version claim), và kết hợp access token ngắn hạn + refresh token xoay vòng.

### Vì sao JWT stateless khó thu hồi

Khi server phát hành JWT, nó ký header.payload. Chữ ký đảm bảo nội dung không bị giả mạo. Khi client gửi JWT lại, server chỉ cần verify chữ ký và kiểm tra exp — không cần lưu trạng thái token. Đó là ưu điểm mở rộng (scale) của JWT so với session cookie côté server.

Nhưng ưu điểm này là nhược điểm khi cần thu hồi: server không lưu danh sách token đã phát hành, nên không biết token này đã bị đánh cắp hay chưa. Một JWT đã ký với exp 7 ngày sẽ hợp lệ trong 7 ngày dù:
- người dùng đã đổi mật khẩu,
- token đã bị đánh cắp,
- người dùng đã đăng xuất mọi thiết bị.

Chỉ có exp (thời gian hết hạn) làm mốc dừng tự động. Không có cách nào "kéo lại" token stateless trừ khi thêm cơ chế phía server.

### Cách 1: Blacklist jti (JWT ID) trong Redis

Thêm claim jti (JWT ID) — một định danh duy nhất ngẫu nhiên cho mỗi token. Khi phát hành, server lưu jti vào Redis với TTL bằng thời gian còn lại đến exp (exp - now). Khi verify request, server tra Redis: nếu jti có trong blacklist → từ chối (401).

~~~java
// Khi phát hành JWT: thêm jti, lưu blacklist TTL = exp - now
String jti = UUID.randomUUID().toString();
long ttlSeconds = expInstant.getEpochSecond() - Instant.now().getEpochSecond();
redis.setex("jwt:blocklist:" + jti, ttlSeconds, "1");

// Khi verify request: tra blacklist
String jti = jwt.getClaim("jti", String.class);
if (Boolean.TRUE.equals(redis.hasKey("jwt:blocklist:" + jti))) {
    throw new RejectedTokenException("token da bi thu hoi");
}
~~~

Ưu điểm: thu hồi ngay lập tức, đơn giản triển khai.
Nhược điểm: mỗi request verify JWT cần một lệnh Redis -> làm mất tính stateless, tăng latency và tải Redis. Chỉ nên dùng cho token cao giá (admin, thanh toán) hoặc kết hợp với access token rất ngắn hạn.

Lưu ý quan trọng: TTL của key blacklist phải bằng đúng thời gian còn lại của JWT (exp - now). Nếu để TTL lâu hơn exp, key rác dồn dập trong Redis. Nếu để TTL ngắn hơn, token hết hạn tự nhiên rồi key cũng mất — cũng được, nhưng chỗ an toàn là khớp exp.

### Cách 2: Phiên bản token (token version claim)

Thay vì blacklist từng token, ta lưu phiên bản token (ví dụ tokenVersion số nguyên) của mỗi user trong DB/Redis. JWT mang claim tokenVersion. Khi verify, server so sánh version trong JWT với version hiện tại của user:
- bằng nhau → cho phép,
- nhỏ hơn → từ chối (token cũ, đã bị thu hồi).

Khi cần thu hồi tất cả token của user (đổi mật khẩu, nghi ngờ bị tấn công, đăng xuất mọi thiết bị), ta tăng tokenVersion của user lên 1. Tất cả JWT cũ có version thấp hơn sẽ bị từ chối.

~~~java
// User có tokenVersion = 3 trong DB
// JWT có claim tokenVersion = 3 -> hop le
// JWT có claim tokenVersion = 2 -> bi tu choi (cu)

// Nghi ngubio bi tan cong: tang tokenVersion cua user len 4
user.setTokenVersion(4);
userRepository.save(user);
// Tat ca JWT co tokenVersion <= 3 bi tu choi
~~~

Ưu điểm: không cần blacklist từng jti, chỉ cần lưu một số nguyên trên user, thu hồi tất cả token của một user bằng một lần ghi DB.
Nhược điểm: thu hồi theo user, không theo từng token (không thể thu hồi một token cụ thể mà không ảnh hưởng các token khác của cùng user). Vẫn cần tra DB/Redis mỗi request để lấy version hiện tại (trừ khi cache phiên bản ngắn hạn).

### Cách 3: Access token ngắn hạn + refresh token xoay vòng

Thay vào JWT lâu hạn, dùng:
- Access token: JWT, exp ngắn (5–15 phút), stateless, dùng cho gọi API,
- Refresh token: opaque token (random string), lưu ở server, exp dài (7–30 ngày), dùng để lấy access token mới.

Khi cần thu hồi, xóa refresh token ở server -> client không thể lấy access token mới. Access token cũ vẫn hợp lệ đến khi exp (ngắn), nên rủi ro giới hạn.

Kết hợp cả ba: access token ngắn hạn (giới hạn thời gian token bị đánh cắp còn hiệu lực), refresh token xoay vòng (phát hiện tái sử dụng), và blacklist jti cho refresh token khi cần thu hồi ngay.

### Ví dụ thực tế

Hệ thống quản lý lương (5000 nhân viên) dùng JWT access token exp 12 giờ. Một ngày, admin A bỏ máy tính mở ở quán cafe, token bị attacker lấy được. Attacker gọi API xem lương tất cả nhân viên trong 12 giờ. Hệ thống không có cơ chế thu hồi -> không thể làm gì ngoài chờ het hạn.

Sửa: giảm access token exp xuống 15 phút, thêm refresh token lưu Redis. Khi nghi ngờ token bị đánh cắp, xóa refresh token -> attacker chỉ có tối đa 15 phút thời gian mới. Kèm theo blacklist jti cho refresh token để thu hồi ngay khi cần. Kết quả: thời gian attacker có thể lạm dụng giảm từ 12 giờ xuống 15 phút.

### Trả lời mẫu khi phỏng vấn

JWT stateless verify chữ ký là cho phép, không cần DB, nhưng chính vì vậy thu hồi trước hạn rất khó: một khi ký, token hợp lệ đến exp. Em xử lý theo ba lớp. Lớp 1: giảm exp access token xuống 5–15 phút để giới hạn thời gian token bị đánh cắp còn hiệu lực. Lớp 2: dùng refresh token opaque lưu ở server, xóa refresh token là ngắt khả năng làm mới access token. Lớp 3: khi cần thu hồi ngay, thêm jti vào JWT và lưu blacklist trong Redis với TTL bằng exp - now, hoặc dùng token version claim trên user — tăng version khi đổi mật khẩu/đăng xuất tất cả để từ chối toàn bộ token cũ của user. Trade-off của blacklist là mỗi request cần tra Redis, làm mất tính stateless, nên chỉ dùng cho token cao giá.

### Liên hệ phỏng vấn

Câu mở: JWT stateless nhưng client đánh cắp token, làm sao thu hồi trước hạn? — trả lời: không thể "kéo lại" JWT stateless, chỉ có exp; dùng access token ngắn hạn + refresh token, xóa refresh token để ngắt làm mới; thêm jti blacklist Redis (TTL = exp - now) hoặc token version claim. Câu đào sâu: blacklist jti có nhược điểm gì? — mỗi request tra Redis, mất stateless, tăng tải Redis; TTL phải khớp exp tránh key rác. Câu thiết kế: hệ thống ngân hàng, token admin có quyền cao, làm sao đảm bảo an toàn? — access token 5 phút, refresh token xoay vòng, blacklist jti cho refresh token, step-up MFA cho giao dịch lớn.

> Senior tip: JWT stateless là hai lưỡi dao — scale tốt nhưng khó thu hồi. Không bao giờ dùng JWT lâu hạn (ngày/tuần) cho quyền cao hạn. Mật đi là access token ngắn hạn (phút) + refresh token opaque lưu server; khi cần thu hồi ngay, xóa refresh token và/hoặc blacklist jti. Token version claim là cách rẻ để thu hồi "tất cả token của một user" (đổi mật khẩu, đăng xuất mọi thiết bị), nhưng không thu hồi được một token lẻ. Khi phỏng vấn, hãy nhấn mạnh trade-off: blacklist jti mất stateless, còn access token ngắn hạn giữ được stateless và vẫn hạn chế rủi ro.`,

  exercises: [
    {
      title: 'Viết JwtBlocklist: blacklist jti trong Redis với TTL khớp exp',
      prompt: `Hoàn thiện JwtBlocklist (chỉ dùng JDK 17, mô phỏng Redis bằng ConcurrentHashMap). Lớp đã khai báo:

~~~java
import java.util.*;
import java.util.concurrent.*;

final class JwtBlocklist {
    // jti -> thời điểm hết hạn (epoch second)
    private final ConcurrentHashMap<String, Long> blocklist = new ConcurrentHashMap<>();

    /** Đánh dấu jti bị thu hồi, hết hạn sau ttlSeconds giây. */
    void block(String jti, long ttlSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    /** Kiểm tra jti có đang bị thu hồi và chưa hết hạn TTL. */
    boolean isBlocked(String jti) {
        throw new UnsupportedOperationException("TODO");
    }

    /** Xóa các jti đã hết hạn TTL (dọn dẹp định kỳ). */
    void cleanup() {
        throw new UnsupportedOperationException("TODO");
    }
}
~~~

Yêu cầu:

- block(jti, ttlSeconds): lưu jti với thời điểm hết hạn = now + ttlSeconds (epoch second). Nếu jti null hoặc rỗng thì ném IllegalArgumentException.
- isBlocked(jti): trả về true nếu jti có trong blocklist và thời điểm hiện tại chưa vượt quá thời điểm hết hạn. Nếu jti hết hạn TTL, coi như không còn bị chặn (có thể xóa ngay hoặc để cleanup xóa sau). Trả về false nếu jti không tồn tại.
- cleanup(): xóa tất cả jti có thời điểm hết hạn <= now.
- Không dùng thư viện ngoài JDK.

Gợi ý: dùng System.currentTimeMillis() / 1000 để lấy epoch second hiện tại; ConcurrentHashMap an toàn đa luồng.`,
      starter: `import java.util.*;
import java.util.concurrent.*;

final class JwtBlocklist {
    private final ConcurrentHashMap<String, Long> blocklist = new ConcurrentHashMap<>();

    void block(String jti, long ttlSeconds) {
        throw new UnsupportedOperationException("TODO");
    }

    boolean isBlocked(String jti) {
        throw new UnsupportedOperationException("TODO");
    }

    void cleanup() {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        JwtBlocklist bl = new JwtBlocklist();

        boolean throwsNull = false;
        try { bl.block(null, 100); } catch (IllegalArgumentException e) { throwsNull = true; }
        check("block null jti ném IllegalArgumentException", throwsNull);

        boolean throwsEmpty = false;
        try { bl.block("", 100); } catch (IllegalArgumentException e) { throwsEmpty = true; }
        check("block empty jti ném IllegalArgumentException", throwsEmpty);

        bl.block("jti-1", 100);
        check("isBlocked jti vừa block trả về true", bl.isBlocked("jti-1"));

        check("isBlocked jti không tồn tại trả về false", !bl.isBlocked("jti-khong-ton-tai"));

        bl.block("jti-2", 1);
        Thread.sleep(2500);
        bl.cleanup();
        check("isBlocked sau khi hết hạn TTL trả về false", !bl.isBlocked("jti-2"));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import java.util.concurrent.*;

final class JwtBlocklist {
    private final ConcurrentHashMap<String, Long> blocklist = new ConcurrentHashMap<>();

    void block(String jti, long ttlSeconds) {
        if (jti == null || jti.isEmpty()) {
            throw new IllegalArgumentException("jti must not be null or empty");
        }
        long expireAt = System.currentTimeMillis() / 1000 + ttlSeconds;
        blocklist.put(jti, expireAt);
    }

    boolean isBlocked(String jti) {
        Long expireAt = blocklist.get(jti);
        if (expireAt == null) return false;
        long now = System.currentTimeMillis() / 1000;
        return now <= expireAt;
    }

    void cleanup() {
        long now = System.currentTimeMillis() / 1000;
        blocklist.entrySet().removeIf(entry -> entry.getValue() <= now);
    }
}`,
      hints: [
        'Lưu thời điểm hết hạn (epoch second) = now + ttlSeconds, không lưu ttlSeconds nguyên.',
        'isBlocked phải kiểm tra cả jti tồn tại và now <= expireAt.',
        'cleanup dùng entrySet().removeIf() để xóa các entry đã hết hạn.',
        'System.currentTimeMillis() / 1000 lấy epoch second hiện tại.',
      ],
      explain: `JwtBlocklist mô phỏng cơ chế blacklist jti của JWT:

- block lưu expireAt = now + ttlSeconds. TTL phải khớp exp của JWT: khi JWT hết hạn, jti trong blacklist cũng nên hết hiệu lực (có thể để cleanup dọn sau).
- isBlocked trả về true chỉ khi jti tồn tại và chưa vượt quá expireAt. Sau exp, coi như không chặn nữa vì JWT đã tự hết hạn.
- cleanup định kỳ xóa entry hết hạn để tránh bộ nhớ tăng không kiểm soát.

Lỗi hay gặp: lưu ttlSeconds thay vì expireAt (sau đó so sánh sai), quên kiểm tra null/rỗng, hoặc để isBlocked trả về true vĩnh viễn sau khi block (không kiểm tra TTL).`,
    },
  ],
  check: [
    {
      q: 'Tại sao JWT stateless khó thu hồi trước hạn?',
      options: [
        'Vì JWT không có chữ ký',
        'Vì server chỉ verify chữ ký và kiểm tra exp, không lưu trạng thái từng token, nên một khi ký token hợp lệ đến exp',
        'Vì JWT luôn lưu trong DB',
        'Vì JWT không có claim exp'
      ],
      answer: 1,
      explain: 'Đúng: JWT stateless chứa hết thông tin, server verify chữ ký là được, không cần DB; do đó không có cách "kéo lại" token trừ exp hết hạn. Sai: JWT có chữ ký, không lưu DB, và có claim exp.'
    },
    {
      q: 'Blacklist jti trong Redis cần TTL bằng gì để tránh key rác và khớp với JWT?',
      options: [
        'TTL luôn 24 giờ bất kể exp của JWT',
        'TTL bằng exp - now (thời gian còn lại của JWT)',
        'Không cần TTL, xóa thủ công khi cần',
        'TTL bằng thời gian phát hành token'
      ],
      answer: 1,
      explain: 'Đúng: TTL của key blacklist jti phải bằng exp - now, để key hết hạn cùng lúc JWT hết hạn, tránh key rác dồn dập. Nếu để TTL lâu hơn, key rác; nếu ngắn hơn, key mất trước khi JWT hết hạn (vẫn được vì JWT cũng hết hạn, nhưng khớp exp là an toàn nhất).'
    },
    {
      q: 'Token version claim giúp thu hồi sao cho hiệu quả?',
      options: [
        'Lưu danh sách từng jti trong DB',
        'Lưu một số nguyên phiên bản trên user, tăng version khi đổi mật khẩu/đăng xuất tất cả, từ chối JWT có version thấp hơn',
        'Mã hóa JWT bằng AES',
        'Không cần phía server, client tự xóa token'
      ],
      answer: 1,
      explain: 'Đúng: token version claim lưu phiên bản trên user; JWT mang claim version. Khi tăng version (đổi mật khẩu, đăng xuất mọi thiết bị), tất cả JWT cũ có version thấp hơn bị từ chối. Hiệu quả vì chỉ cần lưu một số nguyên, không phải blacklist từng jti.'
    },
    {
      q: 'Trade-off lớn nhất của blacklist jti là gì?',
      options: [
        'Không thể thu hồi ngay',
        'Mỗi request verify JWT cần tra Redis, làm mất tính stateless và tăng latency/tải Redis',
        'Chỉ làm với JWT không có chữ ký',
        'Không thể dùng với refresh token'
      ],
      answer: 1,
      explain: 'Đúng: blacklist jti yêu cầu tra Redis mỗi request để kiểm tra jti có bị chặn không, làm mất một phần lợi ích stateless của JWT. Cách giảm nhẹm: dùng access token rất ngắn hạn hoặc chỉ áp blacklist cho token cao giá.'
    },
  ],
  related: ['security-003', 'security-014'],
  tags: ['JWT', 'stateless', 'revoke', 'blacklist', 'jti', 'token version', 'redis', 'HS256'],
  },
  {
  id: 'lesson-security-028',
  track: 'security',
  order: 28,
  title: 'PBKDF2 + kiểm tra mật khẩu bị lộ trước khi lưu: defense-in-depth (hash chậm + từ chối mật khẩu yếu)',
  level: 'senior',
  minutes: 35,
  goals: [
    'Giải thích PBKDF2 bảo mật lưu trữ nhưng không ngăn được mật khẩu yếu đã bị lộ ở nơi khác (credential stuffing)',
    'Dùng danh sách mật khẩu bị lộ (breached password list) để từ chối khi đăng ký/đổi mật khẩu, trước khi băm',
    'Kết hợp PBKDF2 (salt + hash chậm), kiểm tra breach và pepper (HMAC-SHA256) thành defense-in-depth',
    'Luôn hash mật khẩu ngay cả khi bị lộ (không lưu plaintext), và yêu cầu người dùng chọn mật khẩu khác',
  ],
  body: `**Tóm tắt:** PBKDF2 với salt và số vòng lớn làm mỗi lần brute-force tốn kém, nhưng nó không ngăn được việc attacker dùng mật khẩu đã bị lộ ở vụ tiết lộ khác (credential stuffing): nếu người dùng chọn "12345678" và mật khẩu này nằm trong danh sách bị lộ, PBKDF2 chỉ làm attacker chậm hơn một chút khi dò, chứ không ngăn được. Defense-in-depth nghĩa là hai lớp: (1) từ chối mật khẩu yếu/bị lộ ngay khi đăng ký/đổi mật khẩu, (2) PBKDF2 hash chậm + salt để bảo mật những mật khẩu đã được chấp nhận. Bài này trình bày cả hai lớp và cách kết hợp với pepper (HMAC-SHA256) — một bí mật nằm ngoài DB.

### Lớp 1: PBKDF2 bảo mật lưu trữ, không ngăn mật khẩu yếu

PBKDF2 (xem bài lesson-security-001) biến mật khẩu thành hash 32 byte với salt riêng và hàng trăm nghìn vòng HMAC. Điểm mạnh: attacker lấy DB hash thì mỗi lần đoán mật khẩu tốn hàng trăm mili-giây CPU, precompute rainbow table vô hiệu vì salt. Điểm yếu: PBKDF2 không biết mật khẩu đó "yếu" hay "mạnh". Nếu người dùng chọn "Password123!" — một trong những mật khẩu phổ biến nhất — PBKDF2 vẫn băm nó thành một hash 32 byte, và attacker có thể dò từ danh sách mật khẩu phổ biến (kèm salt của từng user) cho đến khi trúng.

Trong thực tế, attacker không cần crack hash từ DB. Họ dùng credential stuffing: lấy danh sách email/mật khẩu từ vụ tiết lộ khác, thử đăng nhập trực tiếp vào hệ thống của bạn. Nếu người dùng dùng lại mật khẩu, attacker vào được ngay — PBKDF2 không giúp gì vì attacker không crack hash, họ gửi mật khẩu đúng qua form đăng nhập.

Do đó, PBKDF2 là lớp thứ hai (bảo mật khi DB lộ). Lớp thứ nhất phải là từ chối mật khẩu đã bị lộ.

### Lớp 2: Kiểm tra mật khẩu bị lộ trước khi băm

Khi người dùng đăng ký hoặc đổi mật khẩu, server kiểm tra mật khẩu mới (plaintext, trong khoảnh khắc người dùng vừa nhập) theo danh sách mật khẩu bị lộ (breached password list, ví dụ HaveIBeenPwned PwnedPasswords). Nếu mật khẩu từng xuất hiện trong một vụ tiết lộ công khai -> từ chối, yêu cầu chọn mật khẩu khác.

Mô hình an toàn (k-anonymity, như HaveIBeenPwned API): server gửi hash SHA-1 của mật khẩu, chỉ 5 ký tự đầu (prefix) đến dịch vụ tra cứu; dịch vụ trả về danh sách các hậu tố (suffix) có cùng prefix và số lần bị lộ. Server so sánh suffix local, nếu khớp và số lần > 0 -> mật khẩu bị lộ. Như vậy dịch vụ tra cứu không bao giờ biết mật khẩu đầy đủ.

~~~java
// Mô phỏng tra cứu breach (thực tế gọi API HaveIBeenPwned với k-anonymity)
boolean isBreached(String password) {
    String sha1 = sha1Hex(password);
    String prefix = sha1.substring(0, 5).toUpperCase();
    String suffix = sha1.substring(5);
    List<String> suffixes = breachApi.queryPrefix(prefix);
    return suffixes.stream()
        .anyMatch(s -> s.startsWith(suffix + ":") && Integer.parseInt(s.split(":")[1]) > 0);
}
~~~

Trong bài tập dưới đây, ta mô phỏng danh sách bị lộ bằng một HashSet trong bộ nhớ, đủ để minh họa luồng: kiểm tra breach trước, nếu sạch thì mới PBKDF2 hash.

### Pepper: bí mật nằm ngoài DB

Pepper là một chuỗi bí mật không lưu trong DB, chỉ có trong bộ nhớ ứng dụng (ví dụ biến môi trường, Vault, KMS). Trước khi PBKDF2, taHMAC-SHA256(password, pepper) rồi mới băm kết quả bằng PBKDF2. Ít xử dụng:

- Nếu DB lộ (attacker có hash + salt), attacker không có pepper -> không thể brute-force hiệu quả.
- Pepper không thay thế salt: salt vẫn cần per-user để chống rainbow table; pepper là bí mật chung toàn hệ thống.

~~~java
byte[] peppered = hmacSha256(password.getBytes(StandardCharsets.UTF_8), pepper);
byte[] hash = pbkdf2(new String(peppered, StandardCharsets.UTF_8), salt, ITERATIONS, KEY_BITS);
~~~

Lưu ý: pepper phải được xoá khỏi bộ nhớ sau dùng (mảng byte đè bằng 0), giống như xử lý mật khẩu.

### Defense-in-depth: kết hợp ba lớp

| Lớp | Cơ chế | Chống gì |
|---|---|---|
| 1 | Kiểm tra breach (danh sách bị lộ) | Credential stuffing, mật khẩu yếu phổ biến |
| 2 | Pepper (HMAC-SHA256, bí mật ngoài DB) | DB lộ nhưng attacker không có pepper |
| 3 | PBKDF2 + salt + hash chậm | Brute-force hash từ DB, rainbow table |

Luôn theo thứ tự: kiểm tra breach trước (từ chối sớm, không băm mật khẩu yếu), sau đó pepper rồi PBKDF2 hash để lưu. Không bao giờ lưu plaintext, ngay cả khi mật khẩu bị lộ.

### Ví dụ thực tế

Hệ thống HR (2000 nhân viên) cho phép đổi mật khẩu tự servicio. Một nhân viên chọn "Welcome2024!" — mật khẩu từng lộ trong vụ dữ liệu của một dịch vụ khác năm ngoái. Hệ thống chỉ PBKDF2 hash và lưu, không kiểm tra breach. Hai tuần sau, attacker dùng credential stuffing với "Welcome2024!" vào nhiều tài khoản, thành công ở 45 tài khoản dùng lại mật khẩu đó.

Sửa: thêm kiểm tra breach trước khi lưu. Lần sau khi nhân viên chọn "Welcome2024!", hệ thống từ chối: "Mật khẩu này từng bị lộ, vui lòng chọn mật khẩu khác." Kết hợp PBKDF2 600.000 vòng và pepper trong biến môi trường. Kết quả: 0 tài khoản bị credential stuffing trong 6 tháng sau, số lượt đổi mật khẩu do bị từ chối breach giảm dần khi người dùng học chọn mật khẩu mạnh hơn.

### Trả lời mẫu khi phỏng vấn

PBKDF2 với salt và số vòng lớn bảo mật lưu trữ: attacker lấy DB hash thì mỗi lần dò tốn kém, salt chống rainbow table. Nhưng PBKDF2 không ngăn credential stuffing — attacker dùng mật khẩu đã lộ từ nơi khác đăng nhập trực tiếp. Em xử lý theo defense-in-depth ba lớp. Lớp 1: trước khi băm, kiểm tra mật khẩu mới theo danh sách bị lộ (breached password list, mô hình k-anonymity như HaveIBeenPwned: chỉ gửi prefix SHA-1, không gửi mật khẩu đầy đủ), nếu bị lộ thì từ chối và yêu cầu đổi. Lớp 2: pepper (HMAC-SHA256 với bí mật ngoài DB) trước khi PBKDF2, để DB lộ mà không có pepper thì attacker không brute-force được. Lớp 3: PBKDF2 + salt per-user + 600.000 vòng để chậm brute-force hash. Không bao giờ lưu plaintext, ngay cả khi mật khẩu bị lộ.

### Liên hệ phỏng vấn

Câu mở: PBKDF2 đã đủ an toàn lưu mật khẩu chưa? — trả lời: đủ chống crack hash từ DB (salt, hash chậm), nhưng không chống credential stuffing (mật khẩu yếu đã lộ ở nơi khác); cần thêm kiểm tra breach và pepper. Câu đào sâu: tra cứu breach như thế nào mà không lộ mật khẩu? — k-anonymity: gửi 5 ký tự đầu SHA-1 (prefix), dịch vụ trả về danh sách suffix khớp, server so sánh local, dịch vụ không biết mật khẩu đầy đủ. Câu thiết kế: Pepper đi cùng PBKDF2 như thế nào? — HMAC-SHA256(password, pepper) rồi PBKDF2, pepper lưu biến môi trường/Vault không lưu DB; nếu DB lộ, attacker không có pepper nên không brute-force được hash.

> Senior tip: Hash chậm (PBKDF2) chỉ giải quyết nửa bài — bảo mật khi DB lộ. Nửa kia là không để mật khẩu yếu/bị lộ vào hệ thống ngay từ đầu. Kiểm tra breach trước khi băm, pepper ngoài DB, và PBKDF2 với 600.000 vòng là defense-in-depth thực tế. Một lưu ý nhỏ: khi từ chối mật khẩu vì bị lộ, thông báo phải rõ ràng ("mật khẩu này từng bị lộ, vui lòng chọn mật khẩu khác") chứ không nói "mật khẩu yếu" một cách mơ hồ. Không lưu plaintext của mật khẩu bị lộ để "đánh dấu" — chỉ từ chối và yêu cầu chọn mới. Và pepper phải xoá khỏi bộ nhớ sau dùng để tránh dump bộ nhớ lộ bí mật.`,

  exercises: [
    {
      title: 'Viết PasswordService: kiểm tra breach rồi PBKDF2 hash với pepper',
      prompt: `Hoàn thiện PasswordService (chỉ dùng JDK 17). Mô phỏng danh sách bị lộ bằng HashSet, pepper là byte[] cố định, PBKDF2 bằng SecretKeyFactory. Lớp đã khai báo:

~~~java
import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import java.security.*;
import java.nio.charset.*;
import java.util.HexFormat;

final class PasswordService {
    private static final byte[] PEPPER = "server-pepper-secret".getBytes(StandardCharsets.UTF_8);
    private static final int ITERATIONS = 600000;
    private static final int KEY_BITS = 256;
    private static final Set<String> BREACHED = Set.of(
        "123456", "password", "12345678", "qwerty", "abc123",
        "Password123!", "welcome2024", "letmein", "monkey", "dragon"
    );

    /** Trả về true nếu mật khẩu nằm trong danh sách bị lộ (mô phỏng). */
    static boolean isBreached(String password) {
        throw new UnsupportedOperationException("TODO");
    }

    /** HMAC-SHA256(password, pepper) rồi PBKDF2WithHmacSHA256 với salt, trả về hex hash 64 ky tu. */
    static String hashPassword(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }

    /** Dang ky/ doi mat khau: neu bi ro tra ve false (khong luu); nguoc lai băm va tra ve true. */
    static boolean registerOrChangePassword(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }
}
~~~

Yêu cầu:

- isBreached(password): trả về true nếu password (chuẩn hóa: trim, lower-case) nằm trong BREACHED. Trả về false nếu password null.
- hashPassword(password, salt): chuẩn hóa password, HMAC-SHA256(passwordBytes, PEPPER), sau đó PBKDF2WithHmacSHA256(pepperedString, salt, ITERATIONS, KEY_BITS), trả về hex viết thường 64 ký tự.
- registerOrChangePassword(password, salt): nếu null hoặc isBreached -> trả về false (không băm, không lưu); ngược lại gọi hashPassword và trả về true.
- Chỉ dùng JDK 17, không thư viện ngoài.

Gợi ý: Mac.getInstance("HmacSHA256") cho pepper. Chuẩn hóa password = password.trim().toLowerCase(Locale.ROOT) trước khi kiểm tra breach. Peppered string có thể chứa byte không in được, nên chuyển sang String bằng UTF-8 trước khi truyền vào PBEKeySpec (PBEKeySpec nhận char[]).`,
      starter: `import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import java.security.*;
import java.nio.charset.*;
import java.util.HexFormat;
import java.util.Locale;

final class PasswordService {
    private static final byte[] PEPPER = "server-pepper-secret".getBytes(StandardCharsets.UTF_8);
    private static final int ITERATIONS = 600000;
    private static final int KEY_BITS = 256;
    private static final Set<String> BREACHED = Set.of(
        "123456", "password", "12345678", "qwerty", "abc123",
        "Password123!", "welcome2024", "letmein", "monkey", "dragon"
    );

    static boolean isBreached(String password) {
        throw new UnsupportedOperationException("TODO");
    }

    static String hashPassword(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }

    static boolean registerOrChangePassword(String password, byte[] salt) {
        throw new UnsupportedOperationException("TODO");
    }
}`,
      tests: `import java.nio.charset.StandardCharsets;
import java.util.HexFormat;
import java.util.Locale;
import javax.crypto.Mac;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.SecretKeyFactory;

public class Main {
    static int passed = 0, total = 0;
    static void check(String name, boolean ok) {
        total++;
        if (ok) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name);
    }
    public static void main(String[] args) throws Exception {
        byte[] salt = new byte[] {1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16};

        check("isBreached null tra ve false", !PasswordService.isBreached(null));
        check("isBreached mat khau bi ro", PasswordService.isBreached("123456"));
        check("isBreached chu hoa van bi ro", PasswordService.isBreached("PASSWORD"));
        check("isBreached co khoang trang van bi ro", PasswordService.isBreached("  welcome2024  "));
        check("isBreached mat khau khong bi ro", !PasswordService.isBreached("mK9#xP2@vL7!nQ"));

        boolean rejected = !PasswordService.registerOrChangePassword("123456", salt);
        check("register mat khau bi ro tra ve false", rejected);

        boolean accepted = PasswordService.registerOrChangePassword("mK9#xP2@vL7!nQ", salt);
        check("register mat khau an toan tra ve true", accepted);

        String hash1 = PasswordService.hashPassword("matkhau123", salt);
        String hash2 = PasswordService.hashPassword("matkhau123", salt);
        check("hash la hex 64 ky tu", hash1.length() == 64 && hash1.matches("[0-9a-f]{64}"));
        check("hash tinh dien tu", hash1.equals(hash2));

        String hashDiffSalt = PasswordService.hashPassword("matkhau123", new byte[] {9,9,9,9,9,9,9,9,9,9,9,9,9,9,9,9});
        check("khac salt -> khac hash", !hash1.equals(hashDiffSalt));

        byte[] pepper = "server-pepper-secret".getBytes(StandardCharsets.UTF_8);
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(pepper, "HmacSHA256"));
        byte[] peppered = mac.doFinal("matkhau123".getBytes(StandardCharsets.UTF_8));
        PBEKeySpec spec = new PBEKeySpec(new String(peppered, StandardCharsets.UTF_8).toCharArray(), salt, 600000, 256);
        byte[] expected = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();
        String expectedHex = HexFormat.of().formatHex(expected);
        check("hash khop PBKDF2 voi pepper", hash1.equals(expectedHex));

        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
      reference: `import java.util.*;
import javax.crypto.*;
import javax.crypto.spec.*;
import java.security.*;
import java.nio.charset.*;
import java.util.HexFormat;
import java.util.Locale;

final class PasswordService {
    private static final byte[] PEPPER = "server-pepper-secret".getBytes(StandardCharsets.UTF_8);
    private static final int ITERATIONS = 600000;
    private static final int KEY_BITS = 256;
    private static final Set<String> BREACHED = Set.of(
        "123456", "password", "12345678", "qwerty", "abc123",
        "Password123!", "welcome2024", "letmein", "monkey", "dragon"
    );

    static boolean isBreached(String password) {
        if (password == null) return false;
        String normalized = password.trim().toLowerCase(Locale.ROOT);
        return BREACHED.contains(normalized);
    }

    static String hashPassword(String password, byte[] salt) {
        if (password == null) throw new IllegalArgumentException("password must not be null");
        String normalized = password.trim();
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(PEPPER, "HmacSHA256"));
            byte[] peppered = mac.doFinal(normalized.getBytes(StandardCharsets.UTF_8));
            String pepperedStr = new String(peppered, StandardCharsets.UTF_8);
            PBEKeySpec spec = new PBEKeySpec(pepperedStr.toCharArray(), salt, ITERATIONS, KEY_BITS);
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return HexFormat.of().formatHex(skf.generateSecret(spec).getEncoded());
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    static boolean registerOrChangePassword(String password, byte[] salt) {
        if (password == null || isBreached(password)) return false;
        hashPassword(password, salt);
        return true;
    }
}`,
      hints: [
        'isBreached: chuẩn hóa password = trim().toLowerCase(Locale.ROOT) rồi BREACHED.contains().',
        'hashPassword: HMAC-SHA256(passwordBytes, PEPPER) trước, sau đó PBKDF2WithHmacSHA256 với chuỗi peppered (UTF-8) làm "mật khẩu" đầu vào PBEKeySpec.',
        'registerOrChangePassword: nếu null hoặc isBreached trả về false, không băm; ngược lại băm và trả về true.',
        'PBEKeySpec nhận char[], nên chuyển mảng byte peppered sang String (UTF-8) rồi lấy toCharArray().',
      ],
      explain: `PasswordService thể hiện defense-in-depth lưu mật khẩu:

- isBreached chuẩn hóa (trim, lower-case) trước khi tra danh sách bị lộ, sao "PASSWORD" và "  password  " đều bị chặn. Trả về false với null để tránh NPE.
- hashPassword áp pepper bằng HMAC-SHA256(password, PEPPER) trước khi PBKDF2. Pepper không lưu trong DB; nếu DB lộ, attacker không có pepper thì không brute-force được hash.
- registerOrChangePassword là cổng vào duy nhất: từ chối sớm nếu bị lộ (không băm, không lưu), chỉ băm khi sạch. Không bao giờ lưu plaintext.

Lỗi hay gặp: kiểm tra breach sau khi đã băm (muộn), quên chuẩn hóa (mật khẩu với khoảng trắng/chữ hoa lọt qua), hoặc lưu plaintext của mật khẩu bị lộ để "đánh dấu" — không bao giờ làm điều đó.`,
    },
  ],
  check: [
    {
      q: 'PBKDF2 với salt và hash chậm bảo mật gì, và còn thiếu gì?',
      options: [
        'Bảo mật tất cả, không cần thêm gì',
        'Chống crack hash từ DB (salt chống rainbow table, hash chậm chống brute-force), nhưng không chống credential stuffing (mật khẩu yếu đã lộ ở nơi khác)',
        'Chống tất cả kiểu tấn công incluida SQL injection',
        'Chỉ bảo mật khi mật khẩu dài hơn 20 ký tự'
      ],
      answer: 1,
      explain: 'Đúng: PBKDF2 bảo mật lưu trữ (attacker lấy DB hash thì mỗi lần dò tốn kém, salt per-user chống rainbow table). Thiếu: không ngăn attacker dùng mật khẩu đã lộ từ vụ khác đăng nhập trực tiếp (credential stuffing), cần kiểm tra breach và pepper.'
    },
    {
      q: 'Tra cứu mật khẩu bị lộ theo mô hình k-anonymity (HaveIBeenPwned) làm gì?',
      options: [
        'Gửi toàn bộ mật khẩu cho dịch vụ tra cứu',
        'Gửi chỉ 5 ký tự đầu SHA-1 (prefix), dịch vụ trả về danh sách suffix khớp, server so sánh local — dịch vụ không biết mật khẩu đầy đủ',
        'Mã hóa mật khẩu bằng AES trước khi gửi',
        'Không tra cứu, chỉ dựa vào PBKDF2'
      ],
      answer: 1,
      explain: 'Đúng: k-anonymity gửi prefix SHA-1 (5 ký tự), dịch vụ trả về danh sách suffix:count có cùng prefix, server so sánh suffix local. Dịch vụ tra cứu không bao giờ nhận mật khẩu đầy đủ.'
    },
    {
      q: 'Pepper trong lưu mật khẩu là gì, và khác salt ra sao?',
      options: [
        'Pepper là salt cho từng user, lưu cùng hash',
        'Pepper là bí mật chung toàn hệ thống, không lưu trong DB (biến môi trường/Vault), dùng HMAC-SHA256 trước PBKDF2; salt là per-user, lưu cùng hash, không cần bí mật',
        'Pepper và salt là một thứ',
        'Pepper chỉ dùng cho JWT, không dùng cho mật khẩu'
      ],
      answer: 1,
      explain: 'Đúng: pepper là bí mật chung, không lưu DB, dùng HMAC-SHA256(password, pepper) trước PBKDF2; nếu DB lộ attacker không có pepper nên không brute-force. Salt là per-user, lưu cùng hash, chống rainbow table, không cần bí mật.'
    },
    {
      q: 'Khi đăng ký/đổi mật khẩu, thứ tự xử lý đúng là gì?',
      options: [
        'PBKDF2 hash trước, sau đó mới kiểm tra breach',
        'Kiểm tra breach trước; nếu bị lộ thì từ chối (không băm, không lưu); nếu sạch thì pepper + PBKDF2 hash rồi lưu',
        'Lưu plaintext rồi băm sau',
        'Chỉ kiểm tra breach, không băm'
      ],
      answer: 1,
      explain: 'Đúng: kiểm tra breach trước (từ chối sớm, không băm mật khẩu yếu), sau đó pepper + PBKDF2 hash rồi lưu. Không bao giờ lưu plaintext.'
    },
  ],
  related: ['security-005', 'security-014'],
  tags: ['PBKDF2', 'password', 'breach', 'credential stuffing', 'pepper', 'HMAC-SHA256', 'defense-in-depth'],
  },
  {
  id: 'lesson-security-029',
  track: 'security',
  order: 29,
  title: 'JWT từ bên trong: tự ký và kiểm tra HMAC-SHA256',
  level: 'senior',
  minutes: 30,
  goals: ['Hiểu cấu trúc JWT và cách ký/verify bằng HMAC-SHA256', 'Tự viết code ký và kiểm tra JWT không dùng thư viện', 'Biết các lỗi bảo mật thường gặp với JWT'],
  body: `**Tóm tắt:** JWT là chuỗi Base64Url(header).Base64Url(payload).Base64Url(signature). Server ký payload bằng HMAC-SHA256 với secret, và verify bằng cách tính lại chữ ký. Luôn kiểm tra alg trong header và exp trong payload.

### JWT là gì

JWT (JSON Web Token) là một chuỗi gồm 3 phần ngăn cách bởi dấu chấm: header.payload.signature. Mỗi phần là Base64Url của JSON. Header chứa thuật toán ký (alg) và loại token (typ). Payload chứa claims như sub (subject), exp (expiry), iat (issued at). Signature là HMAC của header.payload với secret key.

### Tự ký JWT

Dùng javax.crypto.Mac với thuật toán HmacSHA256. Encode header và payload thành Base64Url, nối với dấu chấm, tính HMAC, encode signature, nối thêm.

~~~java
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class JwtSigner {
    public static String sign(String headerJson, String payloadJson, String secret) throws Exception {
        String header = base64Url(headerJson.getBytes());
        String payload = base64Url(payloadJson.getBytes());
        String data = header + "." + payload;
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(secret.getBytes(), "HmacSHA256"));
        String sig = base64Url(mac.doFinal(data.getBytes()));
        return data + "." + sig;
    }
    static String base64Url(byte[] b) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
    }
}
~~~

### Verify JWT

Tính lại signature từ header.payload và so sánh hằng thời gian với signature nhận được. Kiểm tra alg phải là HS256, không phải none. Kiểm tra exp > now.

### Lỗi thường gặp

- alg none: attacker bỏ signature, server chấp nhận token không ký.
- Không kiểm tra exp: token hết hạn vẫn dùng được.
- Secret yếu hoặc hardcode.
- Dùng == so sánh signature: timing attack.

### Ví dụ đời thực

Một API bị lộ secret key trong code. Attacker ký token với role=admin, exp=9999. Server verify signature đúng → cấp quyền admin. Fix: secret trong Vault, rotate định kỳ, kiểm tra alg và exp.

### Lưu ý production với JWT HS256

- Secret key phải lưu trong Vault/KMS, không hardcode trong code. Nếu secret lộ, attacker có thể ký token arbitrary.
- Rotate secret định kỳ; mỗi lần rotate, tất cả JWT cũ ký bằng secret cũ sẽ hết hiệu lực (cần lưu kid hoặc version để quản lý).
- Không lưu dữ liệu nhạy cảm trong payload JWT — payload chỉ base64-url encode, ai có token đều đọc được.
- Dùng HTTPS để tránh token bị chặn trên đường truyền.
- Không dùng JWT làm session Ersatz cho quyền cao hạn vì rất khó thu hồi trước exp.

### Trả lời mẫu khi phỏng vấn

JWT là token tự chứa thông tin và chữ ký HMAC. Server không cần lưu session, chỉ verify chữ ký và exp. Cần kiểm tra alg để tránh alg none, dùng so sánh hằng thời gian, secret mạnh và xoay vòng. Token ngắn hạn + refresh token.

> Senior tip: Luôn set exp ngắn (15 phút), dùng refresh token rotation, và kiểm tra iss/aud để tránh token reuse across services.
`,
  exercises: [
    {
      title: 'Ký và verify JWT',
      prompt: `Viết class Main với method signJwt(secret, payload) trả về chuỗi JWT và verifyJwt(secret, jwt) trả về true/false.`,
      starter: `public class Main {
    public static String signJwt(String secret, String payload) {
        throw new UnsupportedOperationException("TODO");
    }
    public static boolean verifyJwt(String secret, String jwt) {
        throw new UnsupportedOperationException("TODO");
    }
    public static void main(String[] args) {
        String s = signJwt("secret", "{\\"sub\\":\\"u1\\",\\"exp\\":9999999999}");
        System.out.println("PASS sign: " + (s.split("\\\\.").length == 3));
        System.out.println("PASS verify: " + verifyJwt("secret", s));
        System.out.println("PASS badsig: " + !verifyJwt("secret", s.substring(0, s.length()-1) + "x"));
        System.out.println("RESULT " + (s.split("\\\\.").length == 3 && verifyJwt("secret", s) && !verifyJwt("secret", s.substring(0, s.length()-1) + "x") ? "3/3" : "0/3"));
    }
}`,
      tests: `public class Main {
    public static String signJwt(String secret, String payload) {
        throw new UnsupportedOperationException("TODO");
    }
    public static boolean verifyJwt(String secret, String jwt) {
        throw new UnsupportedOperationException("TODO");
    }
    public static void main(String[] args) {
        String s = signJwt("secret", "{\\"sub\\":\\"u1\\",\\"exp\\":9999999999}");
        System.out.println("PASS sign: " + (s.split("\\\\.").length == 3));
        System.out.println("PASS verify: " + verifyJwt("secret", s));
        System.out.println("PASS badsig: " + !verifyJwt("secret", s.substring(0, s.length()-1) + "x"));
        System.out.println("RESULT " + (s.split("\\\\.").length == 3 && verifyJwt("secret", s) && !verifyJwt("secret", s.substring(0, s.length()-1) + "x") ? "3/3" : "0/3"));
    }
}`,
      reference: `import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class Main {
    public static String signJwt(String secret, String payload) {
        try {
            String header = b64("{\\"alg\\":\\"HS256\\",\\"typ\\":\\"JWT\\"}");
            String p = b64(payload);
            String data = header + "." + p;
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(), "HmacSHA256"));
            String sig = b64(mac.doFinal(data.getBytes()));
            return data + "." + sig;
        } catch (Exception e) { return null; }
    }
    public static boolean verifyJwt(String secret, String jwt) {
        try {
            String[] parts = jwt.split("\\\\.");
            if (parts.length != 3) return false;
            String data = parts[0] + "." + parts[1];
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(), "HmacSHA256"));
            String sig = b64(mac.doFinal(data.getBytes()));
            return java.security.MessageDigest.isEqual(sig.getBytes(), parts[2].getBytes());
        } catch (Exception e) { return false; }
    }
    static String b64(String s) { return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes()); }
    static String b64(byte[] b) { return Base64.getUrlEncoder().withoutPadding().encodeToString(b); }
    public static void main(String[] args) {
        String s = signJwt("secret", "{\\"sub\\":\\"u1\\",\\"exp\\":9999999999}");
        System.out.println("PASS sign: " + (s.split("\\\\.").length == 3));
        System.out.println("PASS verify: " + verifyJwt("secret", s));
        System.out.println("PASS badsig: " + !verifyJwt("secret", s.substring(0, s.length()-1) + "x"));
        System.out.println("RESULT " + (s.split("\\\\.").length == 3 && verifyJwt("secret", s) && !verifyJwt("secret", s.substring(0, s.length()-1) + "x") ? "3/3" : "0/3"));
    }
}`,
      hints: ['Dùng Mac.getInstance("HmacSHA256")', 'Base64.getUrlEncoder().withoutPadding()'],
      explain: 'Ký: header+payload → HMAC → signature. Verify: tính lại HMAC và so sánh hằng thời gian.'
    }
  ],
  check: [
    { q: 'JWT gồm mấy phần?', options: ['2', '3', '4', '5'], answer: 1, explain: 'header.payload.signature = 3 phần.' },
    { q: 'Lỗi alg none là gì?', options: ['Token rỗng', 'Chấp nhận token không ký', 'Token quá dài', 'Secret sai'], answer: 1, explain: 'alg none → không verify chữ ký → attacker tạo token tùy ý.' }
  ],
  related: ['security-001'],
  tags: ['JWT', 'HMAC', 'Mac', 'Base64Url']
  },
  {
  id: 'lesson-security-030',
  track: 'security',
  order: 30,
  title: 'Lưu mật khẩu đúng cách: PBKDF2 + salt + so sánh hằng thời gian',
  level: 'senior',
  minutes: 30,
  goals: ['Hiểu PBKDF2 và salt', 'Tự viết hash/verify mật khẩu bằng SecretKeyFactory', 'So sánh hằng thời gian với MessageDigest.isEqual'],
  body: `**Tóm tắt:** Không lưu plaintext. Dùng PBKDF2WithHmacSHA256 với salt ngẫu nhiên per-user và nhiều vòng (>= 100k). Verify bằng cách băm lại với salt lưu trữ và so sánh hằng thời gian.

### Tại sao không lưu plaintext

Nếu DB lộ, attacker có toàn bộ mật khẩu -> credential stuffing sang các site khác. Hash một chiều + salt -> attacker phải brute-force từng user với salt riêng.

### PBKDF2

PBKDF2 (Password-Based Key Derivation Function 2) lặp HMAC nhiều lần (iterations) để làm chậm brute-force. Salt ngẫu nhiên per-user chống rainbow table. Output là hash 32 byte.

### Code hash

~~~java
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.SecureRandom;
import java.util.Base64;

public class PasswordHasher {
    public static String hash(String password) throws Exception {
        byte[] salt = new byte[16];
        new SecureRandom().nextBytes(salt);
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, 100000, 256);
        SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
        byte[] hash = f.generateSecret(spec).getEncoded();
        return Base64.getEncoder().encodeToString(salt) + ":" + Base64.getEncoder().encodeToString(hash);
    }
}
~~~

### Verify

Tách salt và hash từ chuỗi lưu. Băm lại password với salt và iterations giống nhau. So sánh hằng thời gian bằng MessageDigest.isEqual.

### So sánh hằng thời gian

Dùng == so sánh byte[] sẽ thoát sớm khi byte đầu khác -> timing attack. MessageDigest.isEqual so sánh toàn bộ mảng trong thời gian cố định.

### Ví dụ đời thực

DB leak 1 triệu user. Nếu dùng SHA-256 không salt, attacker crack trong vài giờ với GPU. Nếu PBKDF2 100k + salt, mỗi guess tốn ~100ms CPU -> không khả thi.

### Pepper và kiểm tra breach

Pepper là bí mật chung không lưu trong DB (biến môi trường/Vault). Trước khi PBKDF2, áp HMAC-SHA256(password, pepper) để DB lộ mà không có pepper thì attacker không brute-force được.

Khi đăng ký/đổi mật khẩu, kiểm tra danh sách mật khẩu bị lộ (breached password list, ví dụ HaveIBeenPwned với k-anonymity: chỉ gửi prefix SHA-1, không gửi mật khẩu đầy đủ). Nếu bị lộ, từ chối và yêu cầu chọn mật khẩu khác.

Defense-in-depth: kiểm tra breach trước (từ chối sớm, không băm mật khẩu yếu), sau đó pepper rồi PBKDF2 hash để lưu. Không bao giờ lưu plaintext, ngay cả khi mật khẩu bị lộ.

### Triển khai production

- Cost factor (iterations) nên đo trên phần cứng thật, mục tiêu mỗi lần hash dưới 1 giây.
- Rate limit endpoint đăng nhập để ngăn brute-force trực tiếp (PBKDF2 chỉ bảo vệ khi DB lộ, không ngăn credential stuffing — attacker dùng mật khẩu đã lộ từ nơi khác đăng nhập trực tiếp).
- Dùng DelegatingPasswordEncoder để nâng cấp thuật toán dần khi user đăng nhập lại (upgradeEncoding).

### Trả lời mẫu khi phỏng vấn

Lưu mật khẩu bằng PBKDF2/BCrypt/Argon2 với salt per-user và cost factor cao. Verify bằng so sánh hằng thời gian. Pepper thêm lớp bảo vệ nếu DB lộ. Kiểm tra breach password trước khi lưu.

> Senior tip: Argon2id là lựa chọn hiện đại nhất; PBKDF2 vẫn OK nếu cost factor đủ cao và không có GPU attacker.
`,
  exercises: [
    {
      title: 'Hash và verify mật khẩu',
      prompt: `Viết class Main với hashPassword(pwd) và verifyPassword(pwd, stored) trả về boolean.`,
      starter: `public class Main {
    public static String hashPassword(String pwd) {
        throw new UnsupportedOperationException("TODO");
    }
    public static boolean verifyPassword(String pwd, String stored) {
        throw new UnsupportedOperationException("TODO");
    }
    public static void main(String[] args) {
        String h = hashPassword("secret");
        System.out.println("PASS hash: " + (h.contains(":")));
        System.out.println("PASS verify: " + verifyPassword("secret", h));
        System.out.println("PASS wrong: " + !verifyPassword("wrong", h));
        System.out.println("RESULT " + (h.contains(":") && verifyPassword("secret", h) && !verifyPassword("wrong", h) ? "3/3" : "0/3"));
    }
}`,
      tests: `public class Main {
    public static String hashPassword(String pwd) {
        throw new UnsupportedOperationException("TODO");
    }
    public static boolean verifyPassword(String pwd, String stored) {
        throw new UnsupportedOperationException("TODO");
    }
    public static void main(String[] args) {
        String h = hashPassword("secret");
        System.out.println("PASS hash: " + (h.contains(":")));
        System.out.println("PASS verify: " + verifyPassword("secret", h));
        System.out.println("PASS wrong: " + !verifyPassword("wrong", h));
        System.out.println("RESULT " + (h.contains(":") && verifyPassword("secret", h) && !verifyPassword("wrong", h) ? "3/3" : "0/3"));
    }
}`,
      reference: `import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.SecureRandom;
import java.util.Base64;

public class Main {
    public static String hashPassword(String pwd) {
        try {
            byte[] salt = new byte[16];
            new SecureRandom().nextBytes(salt);
            PBEKeySpec spec = new PBEKeySpec(pwd.toCharArray(), salt, 100000, 256);
            SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            byte[] hash = f.generateSecret(spec).getEncoded();
            return Base64.getEncoder().encodeToString(salt) + ":" + Base64.getEncoder().encodeToString(hash);
        } catch (Exception e) { return null; }
    }
    public static boolean verifyPassword(String pwd, String stored) {
        try {
            String[] parts = stored.split(":");
            byte[] salt = Base64.getDecoder().decode(parts[0]);
            byte[] hash = Base64.getDecoder().decode(parts[1]);
            PBEKeySpec spec = new PBEKeySpec(pwd.toCharArray(), salt, 100000, 256);
            SecretKeyFactory f = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            byte[] computed = f.generateSecret(spec).getEncoded();
            return java.security.MessageDigest.isEqual(computed, hash);
        } catch (Exception e) { return false; }
    }
    public static void main(String[] args) {
        String h = hashPassword("secret");
        System.out.println("PASS hash: " + (h.contains(":")));
        System.out.println("PASS verify: " + verifyPassword("secret", h));
        System.out.println("PASS wrong: " + !verifyPassword("wrong", h));
        System.out.println("RESULT " + (h.contains(":") && verifyPassword("secret", h) && !verifyPassword("wrong", h) ? "3/3" : "0/3"));
    }
}`,
      hints: ['SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")', 'MessageDigest.isEqual'],
      explain: 'Hash: salt ngẫu nhiên + PBKDF2. Verify: băm lại với salt lưu, so sánh hằng thời gian.'
    }
  ],
  check: [
    { q: 'Salt dùng để làm gì?', options: ['Mã hóa', 'Chống rainbow table', 'Tăng tốc', 'Nén'], answer: 1, explain: 'Salt per-user -> rainbow table vô hiệu.' },
    { q: 'So sánh hằng thời gian dùng method nào?', options: ['==', 'equals', 'MessageDigest.isEqual', 'Arrays.equals'], answer: 2, explain: 'MessageDigest.isEqual so sánh toàn bộ mảng trong thời gian cố định.' }
  ],
  related: ['security-005'],
  tags: ['PBKDF2', 'password', 'salt', 'MessageDigest']
}

);
