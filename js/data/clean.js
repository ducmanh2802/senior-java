/*
 * Refactoring katas for #/clean (window.CLEAN). Schema and rules: AGENTS.md section 18; sample: clean-001.
 * Gate: node scripts/test-clean.js (starter AND reference pass every test; App.clean finds every declared smell in the
 * starter; the reference scores ≥ 85 with no high-severity finding). Validator: node scripts/validate.js.
 */
(window.CLEAN = window.CLEAN || []).push(
{
  id: 'clean-001',
  title: 'Phí giao hàng: if-else lồng bốn tầng và magic number',
  level: 'mid',
  minutes: 25,
  smells: ['deep-nesting', 'magic-number', 'vague-name', 'flag-param', 'bool-literal'],
  story: `Bạn vừa vào team Logistics của **ShopNhanh** (sàn thương mại điện tử hư cấu). Method {{ShippingService.calc()}} viết từ 4 năm trước, đang được **12 chỗ** gọi: checkout, app mobile, báo cáo đối soát, job tính lại phí…

Sprint tới phải thêm hạng giao **SAME_DAY** và vùng **ISLAND**. Hai lần sửa gần nhất đều sinh bug: một lần quên nhân giảm giá VIP cho hàng EXPRESS ngoại thành, một lần sửa nhầm số 7000 thành 70000 vì không ai biết con số đó là gì.

**Nhiệm vụ:** refactor {{calc()}} cho sạch trước khi thêm tính năng.
- **Giữ nguyên chữ ký public** {{double calc(String, double, boolean, String)}} và **giữ nguyên hành vi**: test đặc tả (characterization test) bên dưới phải xanh cả trước và sau khi sửa.
- Thêm một hạng giao mới sau này chỉ nên cần thêm một dòng dữ liệu, không phải thêm nhánh if.
- Trọng lượng ≤ 0 hoặc loại giao hàng lạ trả về {{-1}} như cũ.`,
  starter: `class ShippingService {
    // tinh phi ship
    public double calc(String t, double w, boolean v, String c) {
        double r = 0;
        if (w > 0) {
            if (t.equals("STANDARD")) {
                if (c.equals("HN") || c.equals("HCM")) {
                    r = 15000 + w * 5000;
                } else {
                    r = 25000 + w * 7000;
                }
            } else {
                if (t.equals("EXPRESS")) {
                    if (c.equals("HN") || c.equals("HCM")) {
                        r = 30000 + w * 8000;
                    } else {
                        r = 45000 + w * 10000;
                    }
                } else {
                    return -1;
                }
            }
            if (v == true) {
                r = r * 0.8;
            }
        } else {
            r = -1;
        }
        return r;
    }
}`,
  tests: `public class Main {
    static int passed = 0, total = 0;

    static void check(String name, double expected, double actual) {
        total++;
        if (Math.abs(expected - actual) < 1e-6) { passed++; System.out.println("PASS " + name); }
        else System.out.println("FAIL " + name + ": expected " + expected + " but was " + actual);
    }

    public static void main(String[] args) {
        ShippingService s = new ShippingService();
        check("standard_noi_thanh", 25000, s.calc("STANDARD", 2, false, "HN"));
        check("standard_ngoai_thanh", 46000, s.calc("STANDARD", 3, false, "DN"));
        check("express_noi_thanh", 42000, s.calc("EXPRESS", 1.5, false, "HCM"));
        check("express_ngoai_thanh_vip", 52000, s.calc("EXPRESS", 2, true, "CT"));
        check("standard_vip", 16000, s.calc("STANDARD", 1, true, "HN"));
        check("trong_luong_0", -1, s.calc("STANDARD", 0, false, "HN"));
        check("trong_luong_am_vip", -1, s.calc("EXPRESS", -2, true, "HN"));
        check("loai_la", -1, s.calc("SAME_DAY", 1, false, "HN"));
        check("loai_la_vip", -1, s.calc("SAME_DAY", 1, true, "HN"));
        System.out.println("RESULT " + passed + "/" + total);
    }
}`,
  reference: `/** Phí giao hàng. Chữ ký public giữ nguyên vì 12 nơi đang gọi; bảng giá nằm trong enum Tier. */
class ShippingService {
    static final double INVALID_FEE = -1;
    private static final double VIP_RATE = 0.8;
    private static final Set<String> METRO_CITIES = Set.of("HN", "HCM");

    enum Zone {
        METRO, PROVINCE;

        static Zone of(String city) {
            return METRO_CITIES.contains(city) ? METRO : PROVINCE;
        }
    }

    record Rate(double baseFee, double feePerKg) {
        double feeFor(double weightKg) {
            return baseFee + weightKg * feePerKg;
        }
    }

    // thêm hạng giao mới = thêm một dòng ở đây
    enum Tier {
        STANDARD(new Rate(15_000, 5_000), new Rate(25_000, 7_000)),
        EXPRESS(new Rate(30_000, 8_000), new Rate(45_000, 10_000));

        private final Rate metro;
        private final Rate province;

        Tier(Rate metro, Rate province) {
            this.metro = metro;
            this.province = province;
        }

        Rate rateIn(Zone zone) {
            return zone == Zone.METRO ? metro : province;
        }
    }

    public double calc(String type, double weightKg, boolean vip, String city) {
        Optional<Tier> tier = parseTier(type);
        if (weightKg <= 0 || tier.isEmpty()) {
            return INVALID_FEE;
        }
        double fee = tier.get().rateIn(Zone.of(city)).feeFor(weightKg);
        return vip ? fee * VIP_RATE : fee;
    }

    private static Optional<Tier> parseTier(String type) {
        return Arrays.stream(Tier.values()).filter(t -> t.name().equals(type)).findFirst();
    }
}`,
  hints: [
    'Viết **guard clause** trước: trọng lượng ≤ 0 hoặc loại giao hàng lạ thì {{return}} ngay. Nhánh chính sẽ hết bị thụt lề.',
    'Bảng giá là **dữ liệu**, không phải logic: một {{enum Tier}} giữ hai mức giá (nội thành, ngoại thành), mỗi mức là {{record Rate(baseFee, feePerKg)}}.',
    'Chữ ký public phải giữ nguyên (12 nơi gọi), nhưng tên tham số thì đổi được: {{type, weightKg, vip, city}}. Cờ {{vip}} vẫn còn là được, vì đó là API cũ.',
  ],
  explain: `**Tóm tắt:** code gốc trộn ba việc trong một method lồng bốn tầng: kiểm tra input, tra bảng giá, áp giảm giá. Bản sạch tách thành guard clause, bảng giá dạng enum + record có tên, và một dòng áp giảm giá VIP. Hành vi giữ nguyên nhờ test đặc tả chạy trước và sau khi sửa.

### Đọc smell trong code gốc
| Smell | Ở đâu | Hậu quả |
|---|---|---|
| Lồng 4 tầng | if trọng lượng → if loại → if thành phố | Đọc phải nhớ 4 điều kiện cùng lúc, dễ đặt nhầm nhánh |
| Magic number | 15000, 5000, 25000… 0.8 | Không ai biết 7000 là gì, sửa nhầm 7000 thành 70000 |
| Tên vô nghĩa | t, w, v, c, r | Phải đọc cả method mới đoán được |
| So sánh với true | {{v == true}} | Thừa, viết {{if (vip)}} |
| Cờ boolean | {{calc(…, boolean v, …)}} | Method làm hai việc; ở đây là API cũ nên giữ |

### Cách refactor từng bước (mỗi bước chạy lại test)
1. **Đổi tên** tham số và biến: {{type, weightKg, vip, city, fee}}. Rủi ro thấp nhất, làm trước.
2. **Guard clause**: {{if (weightKg <= 0 || tier.isEmpty()) return INVALID_FEE;}}. Nhánh chính hết thụt lề.
3. **Tách dữ liệu khỏi logic**: bốn cặp (phí cơ bản, phí mỗi kg) thành {{enum Tier}} với hai {{Rate}}. Thêm SAME_DAY chỉ cần một dòng enum (Open/Closed).
4. **Đặt tên hằng số**: {{VIP_RATE = 0.8}}, {{METRO_CITIES = Set.of("HN", "HCM")}}.

~~~flow
title: Sau refactor
dir: LR
calc((calc))
guard{Hợp lệ?}
tier[Tier: STANDARD, EXPRESS]
zone[Zone.of city]
rate[Rate: base + kg x fee]
vip[Giảm VIP]
calc -> guard
guard -> tier: có
tier -> zone -> rate -> vip
~~~

### Vì sao không dùng Strategy cho mỗi hạng?
Mỗi hạng chỉ khác **số liệu**, không khác **thuật toán**, nên enum + record là đủ. Strategy (interface {{ShippingPolicy}} với nhiều class) hợp khi mỗi hạng tính theo công thức khác hẳn, ví dụ SAME_DAY tính theo khung giờ. Dùng pattern khi chưa cần là over-engineering.

### Lưu ý khi phỏng vấn
Interviewer hay hỏi: "Refactor code legacy không có test thì bắt đầu từ đâu?". Trả lời: viết **characterization test** chụp hành vi hiện tại (kể cả chỗ trông như bug), refactor từng bước nhỏ, mỗi bước chạy test và commit riêng; sửa bug là một PR khác để reviewer phân biệt được.

> Senior tip: bản gốc ném NullPointerException khi {{type}} null, còn bản mới trả {{-1}}. Đó là thay đổi hành vi: ghi rõ trong PR và hỏi owner của 12 chỗ gọi, đừng để nó lọt vào như một hiệu ứng phụ của refactor.`,
  rubric: [
    'Giữ nguyên hành vi: mọi test xanh, chữ ký public calc(String, double, boolean, String) không đổi',
    'Bỏ lồng sâu bằng guard clause hoặc tách method',
    'Thay magic number bằng hằng số, enum hoặc record có tên',
    'Tên tham số và biến nói lên nghiệp vụ (weightKg, city, vip…)',
    'Thêm hạng giao mới không phải sửa chuỗi if-else (Open/Closed), không over-engineering',
  ],
  tags: ['guard clause', 'magic number', 'enum', 'record', 'refactoring', 'characterization test'],
}
);
