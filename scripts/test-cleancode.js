#!/usr/bin/env node
/*
 * Unit tests for the clean-code checker js/core/cleancode.js (App.clean): every rule fires on a smelly snippet and
 * stays quiet on idiomatic code (false positives cost learners' trust more than a missed smell).
 *   node scripts/test-cleancode.js
 */
'use strict';
const C = require('../js/core/cleancode.js');

const CASES = [
  { name: 'arrow code: nesting, magic numbers, vague names, flag, == true', expect: ['deep-nesting', 'magic-number', 'vague-name', 'flag-param', 'bool-literal'], code: `
class Shipping {
    public double calc(String t, double w, boolean v) {
        double r = 0;
        if (w > 0) {
            if (t.equals("STANDARD")) {
                for (int i = 0; i < 3; i++) {
                    if (v == true) {
                        r = 15000 + w * 5000;
                    }
                }
            }
        }
        return r;
    }
}` },
  { name: 'exceptions: empty catch, broad catch, printStackTrace, throws Exception', expect: ['empty-catch', 'catch-generic', 'print-stack', 'throws-generic'], code: `
class Importer {
    void load(String path) throws Exception {
        try { parse(path); } catch (IOException e) { }
        try { parse(path); } catch (Exception e) { e.printStackTrace(); }
    }
    void parse(String p) throws IOException { }
}` },
  { name: 'ignored catch with a reason is fine', not: ['empty-catch'], code: `
class Closer {
    void close(AutoCloseable c) {
        try { c.close(); } catch (Exception ignored) { }
    }
}` },
  { name: 'String == and null collection, raw types', expect: ['string-eq', 'null-collection', 'raw-type'], code: `
class Users {
    List find(String role) {
        String admin = "ADMIN";
        if (role == "ADMIN" || role == admin) return null;
        List out = new ArrayList();
        return out;
    }
}` },
  { name: 'fields: public mutable, static mutable, field injection, Optional field, constant naming, unused private', expect: ['public-field', 'static-mutable', 'field-injection', 'optional-param', 'naming-const', 'unused-private'], code: `
class OrderService {
    public int count;
    private static List<String> cache = new ArrayList<>();
    @Autowired
    private OrderRepository repo;
    private Optional<String> note;
    private static final int maxRetry = 3;
    private String neverUsed;
    void touch() { count++; cache.add("x"); repo.save(note); System.out.println(maxRetry); }
}` },
  { name: 'equals without hashCode, else after return, nested ternary', expect: ['equals-hashcode', 'else-return', 'nested-ternary'], code: `
class Money {
    private final long amount;
    Money(long amount) { this.amount = amount; }
    @Override public boolean equals(Object o) {
        if (!(o instanceof Money)) {
            return false;
        } else {
            return ((Money) o).amount == amount;
        }
    }
    String size() { return amount > 100 ? "big" : amount > 10 ? "mid" : "small"; }
}` },
  { name: 'loops: String += in loop, long condition, System.out, log concat, clock', expect: ['concat-loop', 'long-condition', 'system-out', 'log-concat', 'hidden-clock'], code: `
class Report {
    String build(List<String> rows, boolean a, boolean b, boolean c, boolean d) {
        String out = "";
        for (String row : rows) {
            out += row;
        }
        if (a && b && c && d) System.out.println(out);
        log.info("built at " + LocalDate.now());
        return out;
    }
}` },
  { name: 'long method + too many params + if-chain', expect: ['long-method', 'long-params', 'if-chain', 'complex-method'], code: `
class Fees {
    double fee(String type, double amount, String city, boolean vip, int items, String coupon) {
        double f = 0;
${Array.from({ length: 12 }, (_, i) => `        ${i ? 'else ' : ''}if (type.equals("T${i}")) { f = amount * 0.0${i + 1}; }`).join('\n')}
${Array.from({ length: 26 }, (_, i) => `        f += items * ${i + 3};`).join('\n')}
        return f;
    }
}` },
  { name: 'god class', expect: ['god-class'], code: 'class Everything {\n' + Array.from({ length: 26 }, (_, i) => '    int get' + i + '() { return count + ' + i + '; }').join('\n') + '\n}' },
  { name: 'duplicate block + repeated string + commented code + TODO', expect: ['duplicate-block', 'dup-string', 'commented-code', 'todo'], code: `
class Mailer {
    void welcome(User u) {
        String body = template.load("mail/base");
        body = body.replace("NAME", u.name());
        body = body.replace("DATE", today.format());
        sender.send(u.email(), body);
    }
    void reminder(User u) {
        String body = template.load("mail/base");
        body = body.replace("NAME", u.name());
        body = body.replace("DATE", today.format());
        sender.send(u.email(), body);
        // sender.send(admin, body);
        // audit.log(u);
        // TODO: retry when the SMTP server is down
    }
    void bye(User u) { body("NAME"); }
}` },
  { name: 'resource leak and unused import', expect: ['resource-leak', 'unused-import'], code: `
import java.util.concurrent.ConcurrentHashMap;
import java.io.BufferedReader;
class Lines {
    long count(String path) throws IOException {
        BufferedReader r = new BufferedReader(new FileReader(path));
        return r.lines().count();
    }
}` },
  { name: 'naming: type, method, variable', expect: ['naming-type', 'naming-method', 'naming-var'], code: `
class order_service {
    void Process_Order(int Order_Id) { int m_count = Order_Id; System.err.print(m_count); }
}` },
  { name: 'idiomatic code stays clean', maxScoreLoss: 4, not: ['magic-number', 'vague-name', 'commented-code', 'string-eq', 'raw-type', 'deep-nesting', 'naming-var', 'naming-method', 'unused-private', 'public-field', 'resource-leak', 'nested-ternary', 'bool-literal', 'catch-generic', 'empty-catch', 'flag-param', 'dup-string', 'duplicate-block', 'concat-loop', 'long-condition'], code: `
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** Shipping fee by tier and zone. */
final class ShippingFee {
    private static final double VIP_DISCOUNT = 0.8;
    private static final Map<Zone, Double> PER_KG = Map.of(Zone.METRO, 5_000.0, Zone.PROVINCE, 7_000.0);

    enum Zone { METRO, PROVINCE }

    record Parcel(double weightKg, Zone zone, boolean vip) {
        Parcel {
            if (weightKg <= 0) throw new IllegalArgumentException("weight must be positive");
            Objects.requireNonNull(zone, "zone");
        }
    }

    private final Clock clock;

    ShippingFee(Clock clock) { this.clock = clock; }

    double feeOf(Parcel parcel) {
        double fee = PER_KG.get(parcel.zone()) * parcel.weightKg();
        return parcel.vip() ? fee * VIP_DISCOUNT : fee;
    }

    List<Parcel> heavy(List<Parcel> parcels) {
        if (parcels.isEmpty()) return List.of();
        return parcels.stream().filter(p -> p.weightKg() > HEAVY_KG).toList();
    }

    String describe(Parcel parcel) {
        // if the parcel is heavy, say so (prose comment, not code)
        return "Parcel to " + parcel.zone();
    }

    private static final double HEAVY_KG = 30;

    public static void main(String[] args) {
        ShippingFee f = new ShippingFee(Clock.systemUTC());
        System.out.println(f.feeOf(new Parcel(2.5, Zone.METRO, true)) + 42);
    }
}` },
  { name: 'anonymous class, lambda and switch are not methods; ctor is', expectMethods: ['Worker', 'run', 'compare', 'kind'], code: `
class Worker {
    private final Runnable task;
    Worker() {
        task = new Runnable() { public void run() { System.out.print(""); } };
        Comparator<String> byLen = new Comparator<>() { public int compare(String x, String y) { return x.length() - y.length(); } };
        list.forEach(item -> { if (item != null) { use(item); } });
    }
    String kind(int code) {
        switch (code) { case 1: return "a"; default: return "b"; }
    }
}` },
];

let fail = 0;
for (const c of CASES) {
  const r = C.check(c.code, { lang: 'vi' });
  const rules = new Set(r.findings.map(f => f.rule));
  const errs = [];
  (c.expect || []).forEach(id => { if (!rules.has(id)) errs.push('thiếu ' + id); });
  (c.not || []).forEach(id => { if (rules.has(id)) errs.push('báo nhầm ' + id + ': ' + r.findings.filter(f => f.rule === id).map(f => 'L' + f.line + ' ' + f.msg).join('; ')); });
  if (c.maxScoreLoss != null && 100 - r.score > c.maxScoreLoss) errs.push('điểm ' + r.score + ' (mất > ' + c.maxScoreLoss + '): ' + r.findings.map(f => f.rule + '@L' + f.line).join(', '));
  if (c.expectMethods) {
    const got = C.lex ? null : null;   // methods are internal: infer from metrics
    if (r.metrics.methods !== c.expectMethods.length) errs.push('đếm được ' + r.metrics.methods + ' method, cần ' + c.expectMethods.length);
  }
  r.findings.forEach(f => { if (!C.RULES[f.rule] || !f.msg || /\{\w+\}/.test(f.msg) || !(f.line >= 1)) errs.push('finding hỏng: ' + JSON.stringify(f)); });
  if (errs.length) { fail++; console.log('FAIL ' + c.name + '\n  ' + errs.join('\n  ') + '\n  findings: ' + r.findings.map(f => f.rule + '@L' + f.line).join(', ')); }
  else console.log('PASS ' + c.name + ' (score ' + r.score + ')');
}
// every rule has a test that makes it fire
const fired = new Set();
CASES.forEach(c => C.check(c.code).findings.forEach(f => fired.add(f.rule)));
const silent = Object.keys(C.RULES).filter(id => !fired.has(id));
if (silent.length) { fail++; console.log('FAIL rule chưa có test làm nó báo: ' + silent.join(', ')); }
// English messages are filled too
const en = C.check(CASES[0].code, { lang: 'en' });
if (!en.findings.every(f => !/[ăâđêôơư]/i.test(f.msg + f.fix))) { fail++; console.log('FAIL lang en còn tiếng Việt'); }
if (C.check('   ').score !== null) { fail++; console.log('FAIL code rỗng phải trả score null'); }
console.log(fail ? `\n${fail} test FAIL` : `\nCleancode tests OK: ${CASES.length} case, ${Object.keys(C.RULES).length} rule`);
process.exit(fail ? 1 : 0);
