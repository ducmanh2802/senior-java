/*
 * App.clean — deterministic clean-code checker for Java. Runs in the browser and in Node: no AI, no network, free.
 *   App.clean.check(src, {lang})  → { score 0..100 | null, grade 'A'..'D', gradeLabel, findings, metrics, truncated }
 *                                     findings: [{ rule, sev 'high'|'medium'|'low'|'info', line, name, msg, fix }]
 *   App.clean.RULES               → { id: [sev, [nameVi, msgVi, fixVi], [nameEn, msgEn, fixEn]] }
 *   App.clean.ruleName(id, lang)  → short name (the smell quiz in #/clean lists these)
 *   App.clean.summary(report)     → plain text for the AI reviewer (api/grade.js, focus 'clean')
 * Heuristic on purpose: there is no type information, so a rule fires only on shapes that are a smell in almost any
 * context; thresholds follow common Sonar/Checkstyle defaults. Line numbers are 1-based in the pasted code.
 * Used by js/views/clean.js, scripts/test-clean.js (kata gate) and scripts/test-cleancode.js (unit tests).
 * Owner: integrator. Contract: AGENTS.md section 18.
 */
(function (root) {
  'use strict';

  const RULES = {
    'long-method': ['medium',
      ['Method quá dài', '{name}() dài {n} dòng', 'Tách thành các method nhỏ, mỗi method làm một việc ở cùng một mức trừu tượng (Extract Method).'],
      ['Long method', '{name}() is {n} lines long', 'Split it into small methods that each do one thing at one level of abstraction (Extract Method).']],
    'long-params': ['medium',
      ['Quá nhiều tham số', '{name}() nhận {n} tham số', 'Gom các tham số luôn đi cùng nhau thành record (Parameter Object) hoặc dùng Builder.'],
      ['Too many parameters', '{name}() takes {n} parameters', 'Group parameters that travel together into a record (Parameter Object) or use a Builder.']],
    'deep-nesting': ['medium',
      ['Lồng quá sâu', '{name}() lồng {n} tầng khối lệnh', 'Return sớm bằng guard clause, tách vòng lặp/điều kiện bên trong ra method riêng.'],
      ['Deep nesting', '{name}() nests blocks {n} levels deep', 'Return early with guard clauses and extract the inner loop/condition into its own method.']],
    'complex-method': ['medium',
      ['Quá nhiều nhánh', '{name}() có độ phức tạp cyclomatic {n}', 'Tách nhánh thành method; thay chuỗi if/switch bằng polymorphism, Map hoặc enum có hành vi.'],
      ['Too many branches', '{name}() has cyclomatic complexity {n}', 'Extract branches into methods; replace if/switch chains with polymorphism, a Map or an enum with behaviour.']],
    'god-class': ['medium',
      ['Class ôm quá nhiều việc', 'Class {name}: {n} dòng, {v} method', 'Tách theo trách nhiệm (Single Responsibility): mỗi class chỉ có một lý do để thay đổi.'],
      ['God class', 'Class {name}: {n} lines, {v} methods', 'Split it by responsibility (SRP): one reason to change per class.']],
    'magic-number': ['low',
      ['Magic number', 'Số {v} không có tên ({n} lần)', 'Đặt tên bằng hằng số static final hoặc enum để người đọc hiểu con số nghĩa là gì.'],
      ['Magic number', 'Unnamed number {v} ({n}×)', 'Name it with a static final constant or an enum so readers know what it means.']],
    'dup-string': ['low',
      ['Chuỗi lặp lại', 'Chuỗi "{v}" lặp lại {n} lần', 'Đưa vào hằng số hoặc enum: đổi một chỗ thay vì sửa nhiều chỗ rồi sót.'],
      ['Repeated string', 'String "{v}" appears {n} times', 'Move it to a constant or an enum so a change happens in one place.']],
    'naming-type': ['medium',
      ['Tên kiểu sai quy ước', 'Kiểu {name} không viết PascalCase', 'Class/interface/enum/record viết PascalCase và là danh từ: OrderService, PaymentStatus.'],
      ['Type naming', 'Type {name} is not PascalCase', 'Classes, interfaces, enums and records use PascalCase nouns: OrderService, PaymentStatus.']],
    'naming-method': ['low',
      ['Tên method sai quy ước', 'Method {name}() không viết camelCase', 'Method viết camelCase, bắt đầu bằng động từ: calculateFee(), isExpired().'],
      ['Method naming', 'Method {name}() is not camelCase', 'Methods use camelCase verbs: calculateFee(), isExpired().']],
    'naming-const': ['low',
      ['Tên hằng số sai quy ước', 'Hằng số {name} nên viết UPPER_SNAKE_CASE', 'static final kiểu primitive/String viết hoa có gạch dưới: MAX_RETRY, VAT_RATE.'],
      ['Constant naming', 'Constant {name} should be UPPER_SNAKE_CASE', 'static final primitives and Strings use UPPER_SNAKE_CASE: MAX_RETRY, VAT_RATE.']],
    'naming-var': ['low',
      ['Tên biến sai quy ước', 'Biến {name} không viết camelCase', 'Biến/tham số viết camelCase, không tiền tố kiểu Hungarian (strName, m_count, _id).'],
      ['Variable naming', 'Variable {name} is not camelCase', 'Variables and parameters use camelCase without Hungarian prefixes (strName, m_count, _id).']],
    'vague-name': ['low',
      ['Tên vô nghĩa', 'Tên "{name}" không nói lên ý nghĩa', 'Đặt tên theo vai trò nghiệp vụ: totalFee, activeUsers, retryCount thay cho tmp, data, a.'],
      ['Meaningless name', 'Name "{name}" says nothing', 'Name things by their role: totalFee, activeUsers, retryCount instead of tmp, data, a.']],
    'flag-param': ['low',
      ['Tham số cờ boolean', '{name}() nhận cờ boolean {v}', 'Cờ boolean nghĩa là method làm hai việc: tách thành hai method có tên rõ (hoặc dùng enum).'],
      ['Boolean flag argument', '{name}() takes boolean flag {v}', 'A flag means the method does two things: split it into two well-named methods (or use an enum).']],
    'empty-catch': ['high',
      ['Catch rỗng', 'Khối catch ({v}) nuốt mất exception', 'Ít nhất log kèm ngữ cảnh rồi xử lý hoặc ném lại; nếu cố ý bỏ qua, đặt tên biến là ignored và ghi lý do.'],
      ['Empty catch', 'catch ({v}) swallows the exception', 'At least log with context and handle or rethrow; if it is intentional, name the variable ignored and say why.']],
    'catch-generic': ['medium',
      ['Bắt exception quá rộng', 'Bắt {v} mà không ném lại', 'Chỉ bắt exception cụ thể mà bạn xử lý được; phần còn lại để handler chung (@ControllerAdvice) lo.'],
      ['Catching too broadly', 'Catches {v} without rethrowing', 'Catch only the exceptions you can handle; let the rest reach a global handler (@ControllerAdvice).']],
    'print-stack': ['medium',
      ['printStackTrace()', 'Gọi e.printStackTrace()', 'Dùng logger: log.error("ngữ cảnh", e) để có level, thời gian, trace id và log tập trung.'],
      ['printStackTrace()', 'Calls e.printStackTrace()', 'Use a logger: log.error("context", e) for level, timestamp, trace id and central logging.']],
    'system-out': ['low',
      ['System.out trong code nghiệp vụ', 'System.out/err được gọi {n} lần', 'Dùng logger (SLF4J) với level phù hợp; System.out không có level và không vào log tập trung.'],
      ['System.out in business code', 'System.out/err used {n} times', 'Use a logger (SLF4J) with the right level; System.out has no level and never reaches central logging.']],
    'commented-code': ['low',
      ['Code bị comment', '{n} dòng code bị comment', 'Xoá đi: Git đã giữ lịch sử. Code chết làm người đọc phân vân không biết có cần không.'],
      ['Commented-out code', '{n} commented-out lines', 'Delete it: Git keeps the history. Dead code makes readers wonder whether it matters.']],
    'todo': ['info',
      ['TODO/FIXME còn sót', 'Còn ghi chú {v}', 'Làm luôn, hoặc tạo ticket và ghi mã ticket vào comment.'],
      ['Leftover TODO/FIXME', '{v} note left in the code', 'Do it now, or file a ticket and put its id in the comment.']],
    'string-eq': ['high',
      ['So sánh String bằng ==', 'So sánh String bằng {v}', 'Dùng equals() hoặc Objects.equals(): == so sánh tham chiếu, chỉ đúng tình cờ khi chuỗi được intern.'],
      ['String compared with ==', 'String compared with {v}', 'Use equals() or Objects.equals(): == compares references and only works by accident for interned strings.']],
    'null-collection': ['medium',
      ['Trả về null thay vì collection rỗng', '{name}() trả về null', 'Trả về List.of(), Collections.emptyMap()… (hoặc Optional cho một giá trị): caller không phải kiểm tra null.'],
      ['Returning null for a collection', '{name}() returns null', 'Return List.of(), Collections.emptyMap()… (or Optional for one value) so callers need no null checks.']],
    'else-return': ['low',
      ['else thừa sau return', 'else ngay sau return/throw', 'Bỏ else: nhánh chính không bị thụt lề, đọc thẳng từ trên xuống (guard clause).'],
      ['Redundant else', 'else right after return/throw', 'Drop the else so the main path is not indented and reads top to bottom (guard clause).']],
    'bool-literal': ['low',
      ['So sánh thừa với true/false', 'Thừa {v}', 'Viết thẳng if (paid) / if (!paid), và return luôn biểu thức thay vì if … return true; else return false.'],
      ['Redundant boolean literal', 'Redundant {v}', 'Write if (paid) / if (!paid), and return the condition itself instead of if … return true; else return false.']],
    'raw-type': ['medium',
      ['Raw type', 'Dùng {v} không khai báo generic', 'Khai báo kiểu generic: List<Order>, Map<String, Integer>… để compiler bắt lỗi thay vì ClassCastException lúc chạy.'],
      ['Raw type', '{v} used without type arguments', 'Declare type arguments (List<Order>, Map<String, Integer>…) so the compiler catches errors, not a runtime ClassCastException.']],
    'public-field': ['medium',
      ['Field public sửa được', 'Field {name} là public và không final', 'Để private (final nếu được) và expose hành vi thay vì dữ liệu: class khác không được tự ý đổi state.'],
      ['Mutable public field', 'Field {name} is public and not final', 'Make it private (and final if possible) and expose behaviour, not data.']],
    'static-mutable': ['medium',
      ['State static sửa được', 'Field static {name} không final', 'Global mutable state khó test và không thread-safe: inject dependency hoặc dùng hằng số bất biến.'],
      ['Mutable static state', 'Static field {name} is not final', 'Global mutable state is hard to test and not thread-safe: inject a dependency or use an immutable constant.']],
    'concat-loop': ['medium',
      ['Nối String trong vòng lặp', 'Biến {name} được nối bằng + trong vòng lặp', 'Dùng StringBuilder, String.join() hoặc Collectors.joining(): mỗi lần + tạo một String mới.'],
      ['String concatenation in a loop', '{name} is concatenated with + inside a loop', 'Use StringBuilder, String.join() or Collectors.joining(): every + creates a new String.']],
    'nested-ternary': ['low',
      ['?: lồng nhau', 'Toán tử ?: lồng nhau', 'Đổi thành if/else, switch expression hoặc tách method có tên.'],
      ['Nested ternary', 'Nested ?: operators', 'Use if/else, a switch expression or a well-named method.']],
    'duplicate-block': ['medium',
      ['Code trùng lặp', '{n} dòng giống hệt đoạn ở dòng {v}', 'Tách phần chung thành method (DRY), phần khác nhau thành tham số.'],
      ['Duplicated code', '{n} lines identical to the block at line {v}', 'Extract the common part into a method (DRY) and pass the differences as parameters.']],
    'if-chain': ['medium',
      ['Chuỗi if-else dài', '{name}() có {n} nhánh {v}', 'Thay bằng polymorphism (Strategy), Map<key, handler>, enum có hành vi hoặc switch pattern matching (Java 21).'],
      ['Long if-else chain', '{name}() has {n} {v} branches', 'Replace it with polymorphism (Strategy), a Map<key, handler>, an enum with behaviour or a pattern-matching switch (Java 21).']],
    'unused-private': ['medium',
      ['Code private không dùng', '{v} {name} không được dùng', 'Xoá code chết: Git vẫn giữ lịch sử.'],
      ['Unused private code', '{v} {name} is never used', 'Delete dead code: Git keeps the history.']],
    'field-injection': ['medium',
      ['Inject vào field', '@{v} trên field {name}', 'Dùng constructor injection với field final: không null, dễ new trong test, thấy rõ class phụ thuộc gì.'],
      ['Field injection', '@{v} on field {name}', 'Use constructor injection with final fields: never null, easy to new up in tests, dependencies are explicit.']],
    'log-concat': ['low',
      ['Nối chuỗi trong câu log', 'Câu log ghép chuỗi bằng +', 'Dùng placeholder: log.info("Order {} paid", id): không tốn công nối chuỗi khi level đang tắt.'],
      ['String concatenation in a log call', 'Log message built with +', 'Use placeholders: log.info("Order {} paid", id) so nothing is concatenated when the level is off.']],
    'optional-param': ['low',
      ['Optional làm tham số/field', '{name}: Optional dùng làm {v}', 'Optional dành cho kiểu trả về; tham số tuỳ chọn hãy dùng overload hoặc kiểm tra null rõ ràng.'],
      ['Optional as parameter/field', '{name}: Optional used as a {v}', 'Optional is meant for return types; use overloads or an explicit null check for optional parameters.']],
    'equals-hashcode': ['high',
      ['equals() thiếu hashCode()', '{name} override equals() nhưng không override hashCode()', 'Override cả hai (hoặc dùng record): HashMap/HashSet không tìm thấy object nếu chỉ có equals.'],
      ['equals() without hashCode()', '{name} overrides equals() but not hashCode()', 'Override both (or use a record): HashMap/HashSet cannot find the object with equals alone.']],
    'resource-leak': ['medium',
      ['Resource có thể không được đóng', '{v} mở ngoài try-with-resources', 'Mở resource trong try (…) để luôn được đóng, kể cả khi có exception.'],
      ['Resource may leak', '{v} opened outside try-with-resources', 'Open it in try (…) so it is always closed, even when an exception is thrown.']],
    'long-condition': ['low',
      ['Điều kiện quá dài', 'Điều kiện có {n} toán tử && / ||', 'Tách thành biến hoặc method có tên: boolean canShip = …; if (canShip) …'],
      ['Complex condition', 'Condition with {n} && / || operators', 'Name it with a variable or a method: boolean canShip = …; if (canShip) …']],
    'long-line': ['low',
      ['Dòng quá dài', '{n} dòng dài hơn 120 ký tự', 'Xuống dòng theo từng lời gọi hoặc tham số để không phải cuộn ngang.'],
      ['Long lines', '{n} lines longer than 120 characters', 'Break lines per call or argument so nobody has to scroll sideways.']],
    'hidden-clock': ['low',
      ['Lấy giờ hệ thống trực tiếp', 'Gọi {v} trực tiếp', 'Inject java.time.Clock (Clock.fixed trong test) để test được logic theo ngày giờ.'],
      ['Hidden system clock', 'Calls {v} directly', 'Inject a java.time.Clock (Clock.fixed in tests) so time-based logic is testable.']],
    'throws-generic': ['low',
      ['throws Exception chung chung', '{name}() khai báo throws {v}', 'Khai báo exception cụ thể, hoặc bọc thành exception nghiệp vụ unchecked có ý nghĩa.'],
      ['Generic throws clause', '{name}() declares throws {v}', 'Declare specific exceptions or wrap them in a meaningful unchecked domain exception.']],
    'unused-import': ['low',
      ['Import không dùng', 'Import {v} không được dùng', 'Xoá import thừa (IDE: Optimize Imports).'],
      ['Unused import', 'Import {v} is unused', 'Remove it (IDE: Optimize Imports).']],
  };
  const WEIGHT = { high: 15, medium: 8, low: 3, info: 0 };   // first finding of a rule counts fully, the next 4 count half
  const SEV_ORDER = { high: 0, medium: 1, low: 2, info: 3 };
  const GRADES = { A: ['Sạch', 'Clean'], B: ['Khá sạch', 'Fairly clean'], C: ['Cần refactor', 'Needs refactoring'], D: ['Nhiều code smell', 'Smelly'] };
  const CONTROL = new Set(['if', 'for', 'while', 'switch', 'catch', 'synchronized', 'try', 'do', 'else', 'return', 'new', 'throw', 'super', 'this', 'assert', 'case', 'yield']);
  const MODS = new Set(['public', 'protected', 'private', 'static', 'final', 'abstract', 'synchronized', 'native', 'strictfp', 'default', 'transient', 'volatile', 'sealed']);
  const VAGUE = new Set(['tmp', 'temp', 'data', 'obj', 'str', 'foo', 'bar', 'baz', 'flag', 'res', 'ret', 'val', 'thing', 'stuff', 'dummy',
    'list1', 'list2', 'map1', 'map2', 'arr1', 'arr2', 'abc', 'xyz', 'var1', 'var2', 'value1', 'value2',
    'a', 'b', 'c', 'd', 'f', 'g', 'h', 'l', 'p', 'q', 'r', 's', 'u', 'v', 'w']);
  const CONST_TYPES = /^(int|long|double|float|short|byte|char|boolean|String|Integer|Long|Double|Float|Short|Byte|Character|Boolean|BigDecimal|BigInteger)$/;
  const RESOURCES = 'FileInputStream|FileOutputStream|FileReader|FileWriter|BufferedReader|BufferedWriter|InputStreamReader|OutputStreamWriter|PrintWriter|Scanner|ZipFile|RandomAccessFile|ObjectInputStream|ObjectOutputStream|Socket|ServerSocket';
  const MAX_CHARS = 100000;
  const reEsc = s => s.replace(/[$]/g, '\\$');

  /** Blank comments and the inside of string/char literals (same length, newlines kept), so later regexes see code only. */
  function lex(src) {
    const n = src.length, o = src.split(''), comments = [], strings = [];
    const blank = (a, b) => { for (let k = a; k < b && k < n; k++) if (o[k] !== '\n') o[k] = ' '; };
    let i = 0;
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') {
        let j = src.indexOf('\n', i); if (j < 0) j = n;
        comments.push({ pos: i, text: src.slice(i + 2, j), block: false });
        blank(i, j); i = j;
      } else if (c === '/' && d === '*') {
        let j = src.indexOf('*/', i + 2); j = j < 0 ? n : j + 2;
        comments.push({ pos: i, text: src.slice(i, j), block: true, doc: src[i + 2] === '*' });
        blank(i, j); i = j;
      } else if (c === '"' && src.startsWith('"""', i)) {
        const e = src.indexOf('"""', i + 3), end = e < 0 ? n : e;
        strings.push({ pos: i, value: src.slice(i + 3, end), block: true });
        blank(i + 3, end); i = e < 0 ? n : e + 3;
      } else if (c === '"' || c === "'") {
        let j = i + 1;
        while (j < n && src[j] !== c && src[j] !== '\n') j += src[j] === '\\' ? 2 : 1;
        if (j > n) j = n;
        if (c === '"') strings.push({ pos: i, value: src.slice(i + 1, j) });
        blank(i + 1, j); i = j < n && src[j] === c ? j + 1 : j;
      } else i++;
    }
    return { code: o.join(''), comments, strings };
  }

  function splitParams(s) {
    const segs = []; let depth = 0, cur = '';
    for (const ch of s) {
      if (ch === '<' || ch === '(') depth++; else if (ch === '>' || ch === ')') depth--;
      if (ch === ',' && depth === 0) { segs.push(cur); cur = ''; } else cur += ch;
    }
    segs.push(cur);
    return segs.map(x => x.replace(/@[\w$.]+(\s*\([^)]*\))?/g, ' ').replace(/\bfinal\b/g, ' ').trim()).filter(Boolean)
      .map(x => { const m = /^([\s\S]*?)\s*([A-Za-z_$][\w$]*)$/.exec(x); return m ? { type: m[1].replace(/\s+/g, ' ').trim(), name: m[2] } : { type: x, name: '' }; });
  }

  function check(input, opts) {
    const lang = (opts && opts.lang) || (root.App && root.App.lang) || 'vi';
    let src = String(input == null ? '' : input).replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
    const truncated = src.length > MAX_CHARS;
    if (truncated) src = src.slice(0, MAX_CHARS);
    const metrics = { lines: 0, classes: 0, methods: 0, maxMethodLines: 0, avgMethodLines: 0, maxNesting: 0, maxComplexity: 0 };
    if (!src.trim()) return { score: null, grade: '', gradeLabel: '', findings: [], metrics, truncated };

    const { code, comments, strings } = lex(src);
    const n = code.length;
    const rawLines = src.split('\n'), codeLines = code.split('\n');
    const starts = [0];
    for (let k = 0; k < n; k++) if (src[k] === '\n') starts.push(k + 1);
    const lineOf = pos => { let lo = 0, hi = starts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= pos) lo = mid; else hi = mid - 1; } return lo + 1; };
    const pair = new Int32Array(n).fill(-1), stack = [];
    for (let k = 0; k < n; k++) {
      const ch = code[k];
      if (ch === '{' || ch === '(' || ch === '[') stack.push(k);
      else if (ch === '}' || ch === ')' || ch === ']') { const p = stack.pop(); if (p !== undefined) { pair[p] = k; pair[k] = p; } }
    }
    const lineDepth = [0];
    for (let k = 0, dep = 0; k < n; k++) { const ch = code[k]; if (ch === '{') dep++; else if (ch === '}') dep--; else if (ch === '\n') lineDepth.push(dep); }
    const prevNS = k => { let j = k - 1; while (j >= 0 && /\s/.test(code[j])) j--; return j; };
    const isEff = ln => /[A-Za-z0-9_$"']/.test(codeLines[ln - 1] || '');
    const effBetween = (a, b) => { let c = 0; for (let ln = a; ln <= b; ln++) if (isEff(ln)) c++; return c; };
    const countWord = (name, text) => (text.match(new RegExp('(?:^|[^\\w$])' + reEsc(name) + '(?![\\w$])', 'g')) || []).length;
    const found = [];
    const add = (rule, line, p, sev) => found.push({ rule, line, p: p || {}, sev: sev || RULES[rule][0] });

    // ---- types: class / interface / enum / record with their body range ----
    const classes = [];
    const reType = /\b(class|interface|enum|record)\s+([A-Za-z_$][\w$]*)/g;
    let m;
    while ((m = reType.exec(code))) {
      const p = prevNS(m.index);
      if (p >= 0 && code[p] === '.') continue;                       // Foo.class literal
      let k = m.index + m[0].length, b = -1;
      while (k < n) {
        const ch = code[k];
        if (ch === '(' && pair[k] > k) { k = pair[k] + 1; continue; }   // record header
        if (ch === '{') { b = k; break; }
        if (ch === ';' || ch === '}') break;
        k++;
      }
      if (b < 0 || pair[b] < 0) continue;
      classes.push({ kind: m[1], name: m[2], line: lineOf(m.index), open: b, close: pair[b] });
    }
    const clsAt = pos => { let best = null; for (const c of classes) if (c.open < pos && pos < c.close && (!best || c.open > best.open)) best = c; return best; };

    // ---- methods and constructors: every "{" preceded by ")" [throws …] and a name that is not a keyword ----
    const methods = [];
    for (let b = code.indexOf('{'); b >= 0; b = code.indexOf('{', b + 1)) {
      if (pair[b] < 0) continue;
      let p = prevNS(b);
      if (p < 0) continue;
      let thr = '';
      if (code[p] !== ')') {
        const t = /\)\s*throws\s+([\w$.]+(?:\s*,\s*[\w$.]+)*)$/.exec(code.slice(Math.max(0, p - 300), p + 1));
        if (!t) continue;
        thr = t[1]; p = p - t[0].length + 1;
      }
      const open = pair[p];
      if (open < 0 || open > p) continue;
      const q = prevNS(open);
      if (q < 0) continue;
      const nm = /[A-Za-z_$][\w$]*$/.exec(code.slice(Math.max(0, q - 64), q + 1));
      if (!nm || CONTROL.has(nm[0])) continue;
      const name = nm[0], at = q - name.length + 1;
      const r = prevNS(at), pc = r >= 0 ? code[r] : '';
      const pw = (/[\w$]+$/.exec(code.slice(Math.max(0, r - 40), r + 1)) || [''])[0];
      if (pc === '.' || pc === ',' || pw === 'new' || pw === 'record' || pw === 'class') continue;
      const cls = clsAt(b);
      const isCtor = !!cls && cls.name === name;
      const annotated = r - pw.length >= 0 && code[r - pw.length] === '@';
      if (!isCtor && !(/[\w$>\]]/.test(pc) && !MODS.has(pw) && !annotated)) continue;
      let s = at - 1;
      while (s >= 0) {
        const ch = code[s];
        if (ch === ')' && pair[s] >= 0 && pair[s] < s) { s = pair[s] - 1; continue; }
        if (ch === ';' || ch === '{' || ch === '}') break;
        s--;
      }
      const rawHead = code.slice(s + 1, at);
      const head = rawHead.replace(/@[\w$.]+(\s*\([^)]*\))?/g, ' ');
      const mods = new Set(head.trim().split(/\s+/).filter(w => MODS.has(w)));
      const ret = isCtor ? '' : head.replace(/\b(public|protected|private|static|final|abstract|synchronized|native|strictfp|default)\b/g, ' ')
        .replace(/^\s*<(?:[^<>]|<[^<>]*>)*>/, '').trim();
      const close = pair[b], startLine = lineOf(b), endLine = lineOf(close);
      let dep = 0, maxDep = 0, deepPos = b;
      for (let k = b + 1; k < close; k++) {
        const ch = code[k];
        if (ch === '{') {
          const pb = prevNS(k);
          if (pb >= 0 && /[=\],({]/.test(code[pb]) && pair[k] > k) { k = pair[k]; continue; }   // array initializer
          if (pb >= 0 && code[pb] === ')' && pair[pb] >= 0 && pair[k] > k &&
            /\bnew\s+[\w$.]+(?:\s*<[^;{}()]*>)?\s*$/.test(code.slice(Math.max(0, pair[pb] - 120), pair[pb]))) { k = pair[k]; continue; }   // anonymous class
          dep++; if (dep > maxDep) { maxDep = dep; deepPos = k; }
        } else if (ch === '}') dep--;
      }
      const body = code.slice(b + 1, close);
      const bodyCC = body.replace(/<\s*\?/g, '<_').replace(/\?(?=\s*(?:extends\b|super\b|>|,))/g, '_');
      const cc = 1 + (bodyCC.match(/\b(?:if|for|while|case|catch)\b|&&|\|\||\?/g) || []).length;
      methods.push({
        name, kind: isCtor ? 'ctor' : 'method', line: lineOf(at), open: b, close, startLine, endLine,
        len: startLine === endLine ? 1 : effBetween(startLine + 1, endLine - 1), nest: maxDep, deepLine: lineOf(deepPos), cc,
        params: splitParams(code.slice(open + 1, p)), pOpen: open, pClose: p, mods, ret, thr, cls, annos: rawHead.match(/@[\w$.]+/g) || [],
        isMain: name === 'main' && mods.has('static'),
      });
    }
    const inMain = pos => methods.some(x => x.isMain && x.open < pos && pos < x.close);
    const inMethodNamed = (pos, re) => methods.some(x => re.test(x.name) && x.open < pos && pos < x.close);

    // ---- per method ----
    for (const x of methods) {
      if (x.len > 30) add('long-method', x.line, { name: x.name, n: x.len }, x.len > 60 ? 'high' : 'medium');
      const override = x.annos.indexOf('@Override') >= 0;   // signature dictated by the supertype: only the body is the author's
      if (x.params.length > 4 && !override) add('long-params', x.line, { name: x.name, n: x.params.length }, x.params.length >= 7 ? 'high' : 'medium');
      if (x.nest >= 4) add('deep-nesting', x.deepLine, { name: x.name, n: x.nest }, x.nest >= 6 ? 'high' : 'medium');
      if (x.cc > 10) add('complex-method', x.line, { name: x.name, n: x.cc }, x.cc > 20 ? 'high' : 'medium');
      if (x.kind !== 'method') continue;
      const isTest = x.annos.some(a => /^@(Test|ParameterizedTest|RepeatedTest|TestFactory)$/.test(a));
      if (!/^[a-z][a-zA-Z0-9]*$/.test(x.name) && !isTest) add('naming-method', x.line, { name: x.name });
      const flag = x.params.find(pm => /^(boolean|Boolean)$/.test(pm.type));
      if (flag && !override && !x.mods.has('private') && !/^(set|with|is|has|enable|disable|equals)/.test(x.name)) add('flag-param', x.line, { name: x.name, v: flag.name });
      const body = code.slice(x.open, x.close);
      if (/\b(List|Set|Map|Collection|Iterable|Queue|Deque|Stream|SortedMap|SortedSet|NavigableMap|NavigableSet)\b|\[\]\s*$/.test(x.ret) && /\breturn\s+null\s*;/.test(body)) add('null-collection', x.line, { name: x.name });
      const broadThrows = (x.thr.split(',').map(s => s.trim().replace(/^java\.lang\./, '')).find(s => s === 'Exception' || s === 'Throwable'));
      if (broadThrows && !x.isMain && !override) add('throws-generic', x.line, { name: x.name, v: broadThrows });
      const elifs = (body.match(/\belse\s+if\b/g) || []).length;
      if (elifs >= 4) add('if-chain', x.line, { name: x.name, n: elifs + 1, v: 'else-if' });
      const insts = (body.match(/\binstanceof\b/g) || []).length;
      if (insts >= 3) add('if-chain', x.line, { name: x.name, n: insts, v: 'instanceof' }, 'low');
      const opt = x.params.find(pm => /^Optional\b/.test(pm.type));
      if (opt && !override) add('optional-param', x.line, { name: opt.name, v: ['tham số', 'parameter'] });
      if (x.mods.has('private')) {
        const uses = (code.match(new RegExp('(?:^|[^\\w$])' + reEsc(x.name) + '\\s*\\(|::\\s*' + reEsc(x.name) + '(?![\\w$])', 'g')) || []).length;
        if (uses <= 1) add('unused-private', x.line, { name: x.name + '()', v: 'Method' });
      }
    }

    // ---- per type: naming, size, equals/hashCode, fields ----
    const lombok = /@(Data|Getter|Setter|Value|Builder|Entity|Embeddable|Column|Id|Json\w*|AllArgsConstructor|RequiredArgsConstructor)\b/.test(code);
    const FIELD = /^\s*((?:@[\w$.]+(?:\([^)]*\))?\s+)*)((?:(?:public|protected|private|static|final|transient|volatile)\s+)*)([\w$.]+(?:\s*<.*>)?(?:\s*\[\s*\])*)\s+([A-Za-z_$][\w$]*)\s*(=|;)/;
    for (const c of classes) {
      if (!/^[A-Z][A-Za-z0-9]*$/.test(c.name)) add('naming-type', c.line, { name: c.name });
      const own = methods.filter(x => x.cls === c);
      const len = effBetween(lineOf(c.open), lineOf(c.close));
      if (len > 300 || own.length > 25) add('god-class', c.line, { name: c.name, n: len, v: own.length });
      const eq = own.some(x => x.name === 'equals' && x.params.length === 1 && /^(java\.lang\.)?Object$/.test(x.params[0].type));
      if (eq && !own.some(x => x.name === 'hashCode' && x.params.length === 0)) add('equals-hashcode', c.line, { name: c.name });
      const bodyDepth = lineDepth[lineOf(c.open) - 1] + (code.slice(starts[lineOf(c.open) - 1], c.open + 1).split('{').length - 1)
        - (code.slice(starts[lineOf(c.open) - 1], c.open + 1).split('}').length - 1);
      for (let ln = lineOf(c.open) + 1; ln < lineOf(c.close); ln++) {
        if (lineDepth[ln - 1] !== bodyDepth) continue;
        const fm = FIELD.exec(codeLines[ln - 1]);
        if (!fm || /^(return|throw|package|import|new|else|case|yield)$/.test(fm[3])) continue;
        const anns = fm[1] + ' ' + (codeLines[ln - 2] || '');
        const mods = fm[2], type = fm[3].replace(/\s+/g, ''), name = fm[4];
        const isStatic = /\bstatic\b/.test(mods) || c.kind === 'interface', isFinal = /\bfinal\b/.test(mods) || c.kind === 'interface';
        if (/\bpublic\b/.test(mods) && !isFinal && !isStatic) add('public-field', ln, { name });
        if (isStatic && !isFinal) add('static-mutable', ln, { name });
        const inj = /@(Autowired|Inject)\b/.exec(anns);
        if (inj) add('field-injection', ln, { name, v: inj[1] });
        if (/^Optional\b/.test(type)) add('optional-param', ln, { name, v: ['field', 'field'] });
        if (isStatic && isFinal && CONST_TYPES.test(type) && !/^[A-Z][A-Z0-9_]*$/.test(name) && name !== 'serialVersionUID') add('naming-const', ln, { name });
        if (/\bprivate\b/.test(mods) && !lombok && name !== 'serialVersionUID' && countWord(name, code) <= 1) add('unused-private', ln, { name, v: 'Field' });
      }
    }

    // ---- catch blocks ----
    const reCatch = /\bcatch\s*\(([^)]*)\)\s*\{/g;
    while ((m = reCatch.exec(code))) {
      const ob = m.index + m[0].length - 1, cb = pair[ob];
      if (cb < 0) continue;
      const decl = m[1].replace(/\bfinal\b/, '').trim();
      const vn = (/([A-Za-z_$][\w$]*)\s*$/.exec(decl) || ['', ''])[1];
      const types = decl.replace(/[A-Za-z_$][\w$]*\s*$/, '').split('|').map(s => s.trim().replace(/^java\.lang\./, '')).filter(Boolean);
      const inner = code.slice(ob + 1, cb);
      if (!inner.trim()) {
        if (/^(ignored?|expected)$/i.test(vn)) continue;
        add('empty-catch', lineOf(m.index), { v: types.join(' | ') }, /\S/.test(src.slice(ob + 1, cb)) ? 'low' : 'high');
        continue;
      }
      const broad = types.find(s => s === 'Exception' || s === 'Throwable' || s === 'RuntimeException');
      const usesVar = vn && new RegExp('(?:^|[^\\w$])' + reEsc(vn) + '(?![\\w$])').test(inner);
      if (broad && !/\bthrow\b/.test(inner) && !inMain(m.index)) add('catch-generic', lineOf(m.index), { v: broad }, usesVar ? 'low' : 'medium');
    }

    // ---- declarations: naming, vague names, String variables ----
    const strVars = new Set(), flagged = new Set();
    const bodyOf = pos => { let best = null; for (const x of methods) if (x.open < pos && pos < x.close && (!best || x.open > best.open)) best = x; return best; };
    const DECL = /(?:^|[\s(,;{])(?:final\s+)?(int|long|double|float|short|byte|char|boolean|var|String|[A-Z][\w$]*(?:\s*<[^;(){}=]*>)?)((?:\s*\[\s*\])*)\s+([A-Za-z_$][\w$]*)\s*(?=[=;:,)])/g;
    while ((m = DECL.exec(code))) {
      const type = m[1], name = m[3], pos = m.index + m[0].length - name.length;
      if (type === 'String' && !m[2]) strVars.add(name);
      if (flagged.has(name) || /^[A-Z][A-Z0-9_]*$/.test(name)) continue;
      const ln = lineOf(pos);
      if (/_/.test(name) || /^[A-Z]/.test(name) || /^(m_|_|str[A-Z]|lst[A-Z]|arr[A-Z]|obj[A-Z])/.test(name)) { flagged.add(name); add('naming-var', ln, { name }); continue; }
      if (!VAGUE.has(name) || inMain(pos) || /(Exception|Error|Throwable)$/.test(type)) continue;
      const host = bodyOf(pos);
      const owner = methods.find(x => x.pOpen < pos && pos < x.pClose), isParam = !!owner;
      if (owner && owner.params.length === 2 && owner.params.every(pm => pm.name.length === 1 && pm.type === type)) continue;
      // a one-letter local in a short block is fine (Customer c = byId.get(id)); as a parameter, field or in a long method it is not
      if (name.length > 1 || isParam || (!host && clsAt(pos)) || (host && host.len > 20)) { flagged.add(name); add('vague-name', ln, { name }); }
    }

    // ---- statement-level patterns ----
    const each = (re, fn) => { re.lastIndex = 0; let x; while ((x = re.exec(code))) fn(x); };
    each(/\.\s*printStackTrace\s*\(\s*\)/g, x => add('print-stack', lineOf(x.index)));
    const outs = []; each(/\bSystem\s*\.\s*(?:out|err)\s*\.\s*print/g, x => { if (!inMain(x.index)) outs.push(x.index); });
    if (outs.length) add('system-out', lineOf(outs[0]), { n: outs.length });
    const clocks = []; each(/\b(?:LocalDate|LocalDateTime|LocalTime|Instant|ZonedDateTime|OffsetDateTime|YearMonth)\s*\.\s*now\s*\(\s*\)|\bnew\s+Date\s*\(\s*\)|\bSystem\s*\.\s*currentTimeMillis\s*\(\s*\)/g,
      x => { if (!inMain(x.index)) clocks.push(x); });
    if (clocks.length) add('hidden-clock', lineOf(clocks[0].index), { v: clocks[0][0].replace(/\s+/g, '') });
    each(/"\s*([!=])=(?!=)|([!=])=\s*"/g, x => add('string-eq', lineOf(x.index), { v: (x[1] || x[2]) + '=' }));
    each(/([A-Za-z_$][\w$]*)\s*([!=])=\s*([A-Za-z_$][\w$]*)(?![\w$(.])/g, x => {
      if (x[1] === 'null' || x[3] === 'null') return;
      if (strVars.has(x[1]) && strVars.has(x[3])) add('string-eq', lineOf(x.index), { v: x[2] + '=' });
    });
    each(/\b(?:return|throw)\b[^;{}]*;\s*\}\s*else\b/g, x => add('else-return', lineOf(x.index + x[0].length - 4)));
    each(/[!=]=\s*(?:true|false)\b|\b(?:true|false)\s*[!=]=/g, x => add('bool-literal', lineOf(x.index), { v: x[0].replace(/\s+/g, ' ') }));
    each(/\bif\s*\((?:[^()]|\([^()]*\))*\)\s*(?:return\s+(true|false)\s*;|\{\s*return\s+(true|false)\s*;\s*\})\s*(?:else\s*)?(?:return\s+(true|false)\s*;|\{\s*return\s+(true|false)\s*;\s*\})/g, x => {
      const a = x[1] || x[2], b = x[3] || x[4], pb = prevNS(x.index);
      if (a === b || (pb >= 0 && code[pb] === ')') || /\belse\s*$/.test(code.slice(Math.max(0, x.index - 12), x.index))) return;
      add('bool-literal', lineOf(x.index), { v: 'if … return ' + a + '; else return ' + b + ';' });
    });
    const raws = new Map();
    each(new RegExp('\\bnew\\s+(ArrayList|LinkedList|HashMap|LinkedHashMap|TreeMap|HashSet|LinkedHashSet|TreeSet|ArrayDeque|PriorityQueue|Vector|Hashtable|ConcurrentHashMap|CopyOnWriteArrayList)\\s*\\(', 'g'),
      x => { if (!raws.has(x[1])) raws.set(x[1], x.index); });
    each(/(?:^|[(,;{\s])(List|ArrayList|LinkedList|Map|HashMap|TreeMap|Set|HashSet|TreeSet|Collection|Iterator|Iterable|Optional|Queue|Deque|Comparator|Comparable|Class)\s+([a-z_$][\w$]*)\s*[=;,):]/g,
      x => { if (!raws.has(x[1]) && !/^\s*import\b/.test(codeLines[lineOf(x.index) - 1] || '')) raws.set(x[1], x.index); });
    raws.forEach((pos, type) => add('raw-type', lineOf(pos), { v: type }));
    const loops = [];
    each(/\b(?:for|while)\s*\(/g, x => {
      const po = x.index + x[0].length - 1, pcl = pair[po];
      if (pcl < 0) return;
      let k = pcl + 1; while (k < n && /\s/.test(code[k])) k++;
      if (code[k] === '{' && pair[k] > k) loops.push([k, pair[k]]);
      else if (code[k] !== ';') { const e = code.indexOf(';', k); loops.push([k, e < 0 ? n : e]); }
    });
    each(/\bdo\s*\{/g, x => { const ob = x.index + x[0].length - 1; if (pair[ob] > ob) loops.push([ob, pair[ob]]); });
    strVars.forEach(name => {
      const re = new RegExp('(?:^|[^\\w$.])' + reEsc(name) + '\\s*(?:\\+=|=\\s*' + reEsc(name) + '\\s*\\+)', 'g');
      let x; while ((x = re.exec(code))) { const at = x.index; if (loops.some(([a, b]) => a < at && at < b)) { add('concat-loop', lineOf(at + 1), { name }); break; } }
    });
    const codeT = code.replace(/::/g, '__').replace(/<\s*\?/g, '<_').replace(/\?(?=\s*(?:extends\b|super\b|>|,))/g, '_');
    const ternaries = new Set();
    [/\?[^;{}?:,]*:[^;{},?)]*\?/g, /\?[^;{}:,)]*\?[^;{}]*:[^;{}]*:/g].forEach(re => { let x; while ((x = re.exec(codeT))) ternaries.add(lineOf(x.index)); });
    ternaries.forEach(ln => add('nested-ternary', ln));
    each(/\b(?:log|logger|LOG|LOGGER)\s*\.\s*(?:trace|debug|info|warn|error)\s*\(\s*"[^"\n]*"\s*\+/g, x => add('log-concat', lineOf(x.index)));
    const tryRanges = [];
    each(/\btry\s*\(/g, x => { const po = x.index + x[0].length - 1; if (pair[po] > po) tryRanges.push([po, pair[po]]); });
    each(new RegExp('\\bnew\\s+(' + RESOURCES + ')\\s*\\(|\\.\\s*(getConnection)\\s*\\(', 'g'), x => {
      const at = x.index, after = code.slice(at + x[0].length, at + x[0].length + 30);
      if (tryRanges.some(([a, b]) => a < at && at < b) || inMain(at)) return;
      if (/^\s*(System\.|new\s+String(Writer|Reader)\b)/.test(after) || /\breturn\s*$/.test(code.slice(Math.max(0, at - 20), at))) return;
      add('resource-leak', lineOf(at), { v: x[1] || 'getConnection()' });
    });
    each(/\b(?:if|while)\s*\(/g, x => {
      const po = x.index + x[0].length - 1, pcl = pair[po];
      if (pcl < 0) return;
      const ops = (code.slice(po, pcl).match(/&&|\|\|/g) || []).length;
      if (ops >= 3) add('long-condition', lineOf(x.index), { n: ops });
    });

    // ---- numbers and strings ----
    const nums = new Map();
    each(/(^|[^\w$.])((?:0[xX][\da-fA-F_]+|\d[\d_]*(?:\.\d+)?(?:[eE][+-]?\d+)?)[lLfFdD]?)(?![\w$.])/g, x => {
      const txt = x[2], pos = x.index + x[1].length;
      const clean = txt.replace(/_/g, '').replace(/[lLfFdD]$/, '');
      const v = /^0[xX]/.test(clean) ? parseInt(clean, 16) : parseFloat(clean);
      if (v === 0 || v === 1 || v === 2) return;
      const line = codeLines[lineOf(pos) - 1] || '';
      if (/\b(?:static\s+final|final\s+static)\b/.test(line) || /^\s*(?:(?:private|public|protected)\s+)?final\s+[\w$<>\[\],\s]+\s+[A-Z][A-Z0-9_]*\s*=/.test(line)) return;
      if (/^\s*[A-Z][A-Z0-9_]*\s*\(/.test(line) || /@[\w$.]+\s*\(/.test(line)) return;
      if (inMain(pos) || inMethodNamed(pos, /^(hashCode|equals|toString)$/)) return;
      const key = String(v);
      if (!nums.has(key)) nums.set(key, { line: lineOf(pos), txt, count: 0 });
      nums.get(key).count++;
    });
    [...nums.values()].sort((a, b) => b.count - a.count || a.line - b.line).slice(0, 6)   // the 6 most repeated; fix, re-check, see the rest
      .forEach(e => add('magic-number', e.line, { v: e.txt, n: e.count }));
    const strs = new Map();
    strings.forEach(s => {
      if (s.block || s.value.length < 3 || !/[A-Za-z]/.test(s.value) || inMain(s.pos)) return;
      if (/@[\w$.]+\s*\(/.test(codeLines[lineOf(s.pos) - 1] || '')) return;
      const e = strs.get(s.value) || { line: lineOf(s.pos), count: 0 };
      e.count++; strs.set(s.value, e);
    });
    strs.forEach((e, v) => { if (e.count >= 3) add('dup-string', e.line, { v: v.length > 30 ? v.slice(0, 29) + '…' : v, n: e.count }); });

    // ---- comments ----
    // prose such as "// if the user is VIP, apply the discount" must not count: code needs code punctuation
    const looksCode = t => !!t && !/\{@|^\s*[-*•]/.test(t) && (/^(?:if|for|while|switch|catch)\s*\(/.test(t)
      || (/;\s*$/.test(t) && (/[=(.]/.test(t) || /^(?:return|throw|break|continue)\b/.test(t)))
      || /^[{}]+[;)]*\s*$/.test(t) || /\)\s*\{\s*$/.test(t) || /^(?:else|try|finally)\s*\{/.test(t));
    let run = null;
    const flush = () => { if (run) add('commented-code', run.line, { n: run.n }); run = null; };
    comments.forEach(c => {
      const ln = lineOf(c.pos);
      const tag = /\b(TODO|FIXME|XXX|HACK)\b/.exec(c.text);
      if (tag) add('todo', ln, { v: tag[1] });
      if (!c.block) {
        if (looksCode(c.text.trim())) { if (run && run.last === ln - 1) { run.n++; run.last = ln; } else { flush(); run = { line: ln, last: ln, n: 1 }; } }
        return;
      }
      if (c.doc) return;
      const k = c.text.replace(/^\/\*|\*\/$/g, '').split('\n').map(s => s.replace(/^\s*\*?\s?/, '').trim()).filter(looksCode).length;
      if (k) { flush(); add('commented-code', ln, { n: k }); }
    });
    flush();

    // ---- imports, long lines, duplicated blocks ----
    const imports = [];
    each(/^[ \t]*import\s+(static\s+)?([\w$.]+)\s*;/gm, x => imports.push(x));
    if (imports.length) {
      const rest = code.replace(/^[ \t]*(?:import|package)\s+[^;\n]*;/gm, '');
      imports.forEach(x => { const last = x[2].split('.').pop(); if (last && last !== '*' && countWord(last, rest) === 0) add('unused-import', lineOf(x.index), { v: x[2] }); });
    }
    const long = rawLines.map((l, i) => l.length > 120 ? i + 1 : 0).filter(Boolean);
    if (long.length) add('long-line', long[0], { n: long.length });
    const norm = [];
    codeLines.forEach((tl, i) => {
      const s = tl.trim().replace(/\s+/g, ' ');
      if (s.length >= 6 && /[A-Za-z]/.test(s) && !/^(?:import|package)\b/.test(s) && !/^(?:\} ?else ?\{|else ?\{|try ?\{|\} ?finally ?\{|return;|break;|continue;|default:)$/.test(s)) norm.push({ s, line: i + 1 });
    });
    const WIN = 4, firstAt = new Map(), dups = [];
    for (let i = 0; i + WIN <= norm.length; i++) {
      const key = norm.slice(i, i + WIN).map(x => x.s).join('\n');
      if (!firstAt.has(key)) firstAt.set(key, i);
      else if (i - firstAt.get(key) >= WIN) dups.push([firstAt.get(key), i]);
    }
    for (let k = 0, shown = 0; k < dups.length && shown < 5; k++, shown++) {
      const [j, i] = dups[k]; let len = WIN;
      while (k + 1 < dups.length && dups[k + 1][0] === dups[k][0] + 1 && dups[k + 1][1] === dups[k][1] + 1) { k++; len++; }
      add('duplicate-block', norm[i].line, { n: len, v: norm[j].line });
    }

    // ---- score ----
    const L = lang === 'en' ? 2 : 1;
    const fill = (tpl, p) => tpl.replace(/\{(\w+)\}/g, (_, k) => { const v = p[k]; return v == null ? '' : Array.isArray(v) ? v[L - 1] : String(v); });
    const byRule = {};
    found.forEach(f => { (byRule[f.rule] = byRule[f.rule] || []).push(WEIGHT[f.sev]); });
    let penalty = 0;
    Object.keys(byRule).forEach(k => byRule[k].sort((a, b) => b - a).slice(0, 5).forEach((w, i) => { penalty += i ? w / 2 : w; }));
    const score = Math.max(0, Math.round(100 - penalty));
    const grade = score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : 'D';
    const findings = found.map(f => ({ rule: f.rule, sev: f.sev, line: f.line, name: RULES[f.rule][L][0], msg: fill(RULES[f.rule][L][1], f.p), fix: RULES[f.rule][L][2] }))
      .sort((a, b) => SEV_ORDER[a.sev] - SEV_ORDER[b.sev] || a.line - b.line);
    const lens = methods.map(x => x.len);
    Object.assign(metrics, {
      lines: codeLines.filter((_, i) => isEff(i + 1)).length, classes: classes.length, methods: methods.length,
      maxMethodLines: lens.length ? Math.max(...lens) : 0, avgMethodLines: lens.length ? Math.round(lens.reduce((a, b) => a + b, 0) / lens.length) : 0,
      maxNesting: methods.length ? Math.max(...methods.map(x => x.nest)) : 0, maxComplexity: methods.length ? Math.max(...methods.map(x => x.cc)) : 0,
    });
    return { score, grade, gradeLabel: GRADES[grade][L - 1], findings, metrics, truncated };
  }

  /** Short name of a rule in the UI language. */
  function ruleName(id, lang) { const r = RULES[id]; return r ? r[(lang || (root.App && root.App.lang)) === 'en' ? 2 : 1][0] : id; }

  /** Plain-text digest for the AI reviewer (always Vietnamese, ≤ ~3000 chars). */
  function summary(r) {
    if (!r || r.score == null) return '';
    const m = r.metrics;
    return ('Máy chấm clean code: ' + r.score + '/100 (' + r.grade + '); ' + m.methods + ' method, dài nhất ' + m.maxMethodLines +
      ' dòng, lồng tối đa ' + m.maxNesting + ', cyclomatic tối đa ' + m.maxComplexity + '.\n' +
      r.findings.slice(0, 30).map(f => 'L' + f.line + ' [' + f.sev + '] ' + f.rule + ': ' + f.msg).join('\n')).slice(0, 3000);
  }

  const api = { check, RULES, ruleName, summary, lex };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root.App) root.App.clean = api;
})(typeof window !== 'undefined' ? window : globalThis);
