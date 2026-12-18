# T4004 — Lộ trình (#/assess): nút "Đặt lại lộ trình" + đổi ngày bắt đầu + dồn khối lượng khi rút ngắn

Status: DONE
Agent: kilo
Owns: `js/views/assess.js`, `css/views/assess.css`

## Bối cảnh
Lộ trình lưu ở App.store.data.assess.plan = {createdAt, hours, timeline, weeks[{n, m, items[]}], ...} (xem buildPlan ~dòng 257).
Tuần hiện tại = floor((now - plan.createdAt) / 7 ngày) + 1 (assess.js ~dòng 353 và dashboard.js assessToday dùng cùng công thức).
Người dùng bỏ dở vài tuần → dashboard báo "tuần 3/5" dù chưa học gì. Cần cho đặt lại.

## Việc cần làm
1. Ở màn kết quả/lộ trình của #/assess, thêm nút "🔄 Đặt lại lộ trình" (i18n vi + en như các khoá assess.* có sẵn) mở form nhỏ:
   - Ngày bắt đầu (input date, mặc định hôm nay).
   - Số tuần muốn hoàn thành (mặc định = số tuần lộ trình hiện tại, min 1, max số tuần hiện tại + 8).
   - Checkbox "Bỏ các mục đã hoàn thành" (mặc định bật: mục bài học đã known/graded không đưa vào lộ trình mới — dùng đúng tiêu chí 'done' mà view đang dùng).
2. Khi lưu: gom toàn bộ items (theo thứ tự cũ) → chia đều vào N tuần theo tổng phút (tham lam như buildPlan nhưng cap = ceil(tổng phút / N)). Cập nhật plan.weeks, plan.timeline = N, plan.hours = ceil(cap/60), plan.needHours, plan.createdAt = ngày bắt đầu lúc 00:00 (App.startOfDay). Đặt plan.resetAt = Date.now(); assess.updatedAt = Date.now(); App.store.save().
3. Nếu N nhỏ hơn số tuần cũ (khối lượng mỗi tuần tăng): hiện dòng cảnh báo trước khi lưu "Mỗi tuần ~X giờ (~Y phút/ngày), trước đây Z giờ" (Y = X*60/6, nghỉ 1 ngày/tuần).
4. confirm() trước khi ghi đè. Không xoá kết quả test (scores) — chỉ đổi plan.
5. Ngày bắt đầu ở tương lai: tuần hiện tại tính ra ≤ 0 → các nơi hiển thị phải kẹp về 1 (assess.js đã Math.max? kiểm tra; dashboard.js đã kẹp Math.max(1,...) — không sửa dashboard).
6. Logic chia tuần viết thành hàm thuần (ví dụ rebalance(items, n)) và test bằng node với scripts/browser-shim.js; ghi lệnh test + kết quả vào Notes.

## Luật
- Đọc AGENTS.md. Tiếng Việt có dấu. Chỉ sửa file trong Owns; cần đổi file khác thì ghi Notes.
- Không mở trình duyệt. KHÔNG commit, không git stash/checkout/reset.

## Nghiệm thu
`node --check js/views/assess.js`; `node scripts/validate.js` → OK; `node scripts/check-owned.js tasks/T4004-plan-reset.md` → `check-owned: OK`.
Xong: `Status: DONE`, Notes ghi hàm/dòng đã đổi để integrator test UI.

## Notes

File đổi (chỉ 2 file trong Owns):
- `js/views/assess.js`: i18n `assess.reset*` (vi/en, ~dòng 54/108); helpers `parseDateInput` (~365), `rebalance` (~377), `filterCompleted` (~409), `resetPlanState` (~414); UI `updateResetHint` (~706), `resetFormHtml` (~719), `resetSave` (~736); nút + form ở `planStepHtml`/`savedHtml`/`resultHtml`; handler `reset-plan/reset-cancel/reset-save` + `input/change` cho `#asReset*`; export thêm `rebalance/filterCompleted/resetPlanState/resetNumbers/resetFormHtml/resetSave` trong `App.assess` (~938).
- `css/views/assess.css`: style `.as-reset*` (~95-102), dark mode tự động qua CSS var.

Hành vi:
- Nút "🔄 Đặt lại lộ trình" ở bước 5 (plan chưa lưu), màn đã lưu, và màn kết quả khi đã có plan saved. Form: ngày bắt đầu (mặc định hôm nay), số tuần (mặc định = tuần hiện tại, min 1, max tuần hiện tại + 8), checkbox "Bỏ các mục đã hoàn thành" (mặc định bật).
- Lưu: flatten items theo thứ tự cũ → `rebalance` greedy với cap=ceil(total/N) (buildPlan rule, không split item) → luôn đúng N tuần: nếu greedy cần nhiều tuần hơn thì merge các tuần kề có tổng nhỏ nhất (giữ thứ tự), nếu nội dung ngắn hơn thì pad tuần rỗng. Cập nhật `plan.weeks`, `timeline=N`, `hours=ceil(cap/60)`, `totalMinutes`, `needHours=ceil(total/60/N)`, `createdAt=startTs` (00:00 local qua `App.startOfDay`), `resetAt=Date.now()`; `mutate` chỉ ghi `a.plan` (history/scores giữ) và `assess.updatedAt`. Sau lưu chuyển màn "Đã lưu".
- `filterCompleted` bỏ lesson có `App.store.getStatus(id) === 'known'` — đúng tiêu chí `done` trong `itemHtml` (chỉ lesson, không bỏ questions/quiz).
- Cảnh báo live trong form + trong confirm khi `newHours > oldHours`: "Mỗi tuần ~X giờ (~Y phút/ngày), trước đây Z giờ" với Y=X*60/6. `parseDateInput` chặn ngày vô hiệu (vd 2026-02-30). N ngoài 1..oldWeeks+8 hoặc ngày sai → lỗi trong form, không ghi.
- Tuần hiện tại: dùng `currentWeek` có sẵn `Math.max(1, Math.min(weeks.length, n))` nên startDate tương lai → tuần 1; không sửa dashboard. Ngày quá khứ vượt cuối kế hoạch → clamp cuối tuần (như cũ).
- Lưu ý integrator: reset luôn ghi thẳng `a.plan` và chuyển màn đã lưu (kể cả reset ở bước 5 plan chưa lưu) — theo yêu cầu "khi lưu ... App.store.save()". Nếu muốn giữ trạng thái "chưa lưu" thì tách nhánh ở `resetSave`. `rebalance` guarantee N tuần; khi N bin không khả thi do item lớn, tuần có thể vượt cap (plan.hours vẫn theo cap như spec). Không sửa data/index-light/dashboard/docs.

Test Node (scripts/browser-shim.js), PASS:
```
node -e "
const A=require('./scripts/browser-shim.js'); require('./js/views/assess.js');
const a=A.assess, assert=require('assert');
const items=[{k:'lesson',id:'l1',m:30},{k:'questions',id:'t1',n:2,m:20},{k:'quiz',id:'',m:25},{k:'lesson',id:'l2',m:25}];
const r2=a.rebalance(items,2); assert.equal(r2.weeks.length,2); assert.deepEqual(r2.weeks.map(w=>w.m),[50,50]);
assert.deepEqual(r2.weeks.flatMap(w=>w.items.map(i=>i.id)),['l1','t1','','l2']);
const r3=a.rebalance(items,3); assert.equal(r3.weeks.length,3); assert.equal(r3.weeks.reduce((s,w)=>s+w.m,0),100);
assert.deepEqual(r3.weeks.flatMap(w=>w.items.map(i=>i.id)),['l1','t1','','l2']);
assert.ok(Math.max(...r3.weeks.map(w=>w.m)) <= 45, 'merge keeps weeks balanced');
assert.deepEqual(a.filterCompleted([{k:'lesson',id:'x',m:10},{k:'quiz',id:'',m:5}],id=>id==='x').map(i=>i.id),['']);
const start=A.startOfDay(new Date(2026,1,5).getTime());
const np=a.resetPlanState({hours:8,timeline:16,stages:[{id:'s1'}],weeks:[]},items,3,start,0);
assert.equal(np.timeline,3); assert.equal(np.hours,Math.ceil(r3.cap/60)); assert.equal(np.needHours,Math.ceil(100/60/3)); assert.equal(np.resetAt,0);
assert.deepEqual(np.stages,[{id:'s1'}]); assert.equal(np.createdAt,start);
assert.equal(a.parseDateInput('2026-02-30'),null); assert.equal(a.parseDateInput('2026-02-05'),start);
const hours=8, W=16; const big=[]; for(let i=0;i<W;i++) big.push({k:'lesson',id:'l'+i,m:hours*60,st:'p'+(i%4+1)}); big.push({k:'quiz',id:'',m:20,st:'p1'});
const wk=[]; big.forEach(it=>{const w={n:wk.length+1,m:0,items:[]}; wk.push(w); w.items.push(it); w.m+=it.m;});
const target={weeks:wk,hours,timeline:W,totalMinutes:big.reduce((s,i)=>s+i.m,0)};
assert.ok(a.resetNumbers(target,12,false).x>8); assert.ok(a.resetNumbers(target,20,false).x<=8);
A.store.setStatus('l0','known');
const base={companyId:'c1',companyName:'C1',createdAt:0,profile:{hours},hours,timeline:W,totalMinutes:target.totalMinutes,needHours:5,stages:[{id:'p1'}],weeks:wk};
A.store.data.assess={history:[{at:1,scores:{core:50},overall:50,level:'mid',profile:{}}],plan:base,updatedAt:0};
const S=a.state; S.step='saved'; S.plan=null; S.resetOpen=false; S.resetError='';
const els={'#asResetWeeks':{value:'8'},'#asResetStart':{value:'2026-03-01'},'#asResetDone':{checked:true}};
const root={innerHTML:'',querySelector(s){return els[s]||null;}};
global.confirm=()=>true; a.resetSave(root);
let saved=A.store.data.assess;
assert.equal(saved.history.length,1); assert.equal(saved.plan.timeline,8); assert.equal(saved.plan.createdAt,A.startOfDay(new Date(2026,2,1).getTime()));
assert.equal(saved.plan.weeks.length,8); assert.equal(saved.plan.totalMinutes,saved.plan.weeks.reduce((s,w)=>s+w.m,0));
assert.ok(!saved.plan.weeks.some(w=>w.items.some(i=>i.id==='l0')));
assert.equal(saved.plan.hours,Math.ceil(saved.plan.totalMinutes/8/60)); assert.equal(saved.plan.needHours,Math.ceil(saved.plan.totalMinutes/60/8)); assert.ok(saved.plan.resetAt>0);
const after=saved.plan; global.confirm=()=>false; els['#asResetWeeks'].value='6'; a.resetSave(root);
assert.equal(A.store.data.assess.plan,after); assert.equal(A.store.data.assess.plan.timeline,8);
const future=A.startOfDay(Date.now()+7*86400000); assert.equal(a.currentWeek({createdAt:future,weeks:new Array(5).fill(0).map((_,i)=>({n:i+1,m:0,items:[]}))}),1);
const html=a.resetFormHtml({weeks:new Array(16).fill(0).map((_,i)=>({n:i+1,m:100,items:[]})),hours});
assert.match(html,/max=\"24\"/); assert.match(html,/value=\"16\"/); assert.match(html,/id=\"asResetHint\"/);
console.log('PASS final: rebalance (order/total/N/balanced merge), filterCompleted, resetPlanState, parseDateInput, warning threshold, resetSave save/cancel, currentWeek future=1, resetFormHtml');
"
```
Kết quả: `PASS final: rebalance (order/total/N/balanced merge), filterCompleted, resetPlanState, parseDateInput, warning threshold, resetSave save/cancel, currentWeek future=1, resetFormHtml`.

Kiểm tra nghiệm thu:
- `node --check js/views/assess.js` → OK.
- `node scripts/validate.js` → exit 0, `OK — không có lỗi.` (còn cảnh báo unrelated từ file khác: path.js thiếu vài lesson, related-index/search-index cũ).
- `node scripts/check-owned.js tasks/T4004-plan-reset.md` → exit 0, in `check-owned: no js/data file owned, nothing to check` (script này chỉ kiểm file `js/data/*.js`; Owns là view/css nên không có bài Java/data để chạy — thay bằng `node --check` + helper test + validate ở trên). Diff không có CJK/kana/hangul (đã kiểm).
- Không commit/stash/checkout/reset; không kill tiến trình; không mở trình duyệt; không npm install.
Reviewed-by: verify-only (code/UI task)
