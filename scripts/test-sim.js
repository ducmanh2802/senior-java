/*
 * Test suite for SimCore (CPU scheduling + Race condition).
 * Run with: node scripts/test-sim.js
 * Exits with code 1 on failure.
 */
// SimCore lives at the top of js/views/sim.js (views load as ONE lazy file); evaluate that file with a stub App.
const SimCore = (() => {
  const noop = new Proxy(function () {}, { get: () => noop, apply: () => noop });
  const ctx = { App: noop, console };
  ctx.window = ctx; ctx.globalThis = ctx;
  require('vm').runInNewContext(require('fs').readFileSync(require('path').join(__dirname, '../js/views/sim.js'), 'utf8'), ctx);
  if (!ctx.SimCore) throw new Error('window.SimCore not defined by js/views/sim.js');
  return ctx.SimCore;
})();

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log('  ✓ ' + message);
    passed++;
  } else {
    console.error('  ✗ ' + message);
    failed++;
  }
}

function assertEqual(actual, expected, message) {
  if (actual === expected) {
    console.log('  ✓ ' + message);
    passed++;
  } else {
    console.error('  ✗ ' + message + ' — expected ' + expected + ', got ' + actual);
    failed++;
  }
}

function assertClose(actual, expected, epsilon, message) {
  if (Math.abs(actual - expected) <= epsilon) {
    console.log('  ✓ ' + message);
    passed++;
  } else {
    console.error('  ✗ ' + message + ' — expected ~' + expected + ', got ' + actual);
    failed++;
  }
}

function assertArrayClose(actual, expected, epsilon, message) {
  if (actual.length !== expected.length) {
    console.error('  ✗ ' + message + ' — length mismatch: expected ' + expected.length + ', got ' + actual.length);
    failed++;
    return;
  }
  let ok = true;
  for (let i = 0; i < actual.length; i++) {
    if (Math.abs(actual[i] - expected[i]) > epsilon) {
      console.error('  ✗ ' + message + '[' + i + '] — expected ~' + expected[i] + ', got ' + actual[i]);
      ok = false;
      failed++;
    }
  }
  if (ok) {
    console.log('  ✓ ' + message);
    passed++;
  }
}

function assertArrayEqual(actual, expected, message) {
  if (actual.length !== expected.length) {
    console.error('  ✗ ' + message + ' — length mismatch: expected ' + expected.length + ', got ' + actual.length);
    failed++;
    return;
  }
  let ok = true;
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] !== expected[i]) {
      console.error('  ✗ ' + message + '[' + i + '] — expected ' + expected[i] + ', got ' + actual[i]);
      ok = false;
      failed++;
    }
  }
  if (ok) {
    console.log('  ✓ ' + message);
    passed++;
  }
}

console.log('\n=== CPU Scheduling Tests ===\n');

// Sample processes from standard textbook example (Silberschatz OS book)
// P1: arrival=0, burst=8, priority=3
// P2: arrival=1, burst=4, priority=1
// P3: arrival=2, burst=9, priority=4
// P4: arrival=3, burst=5, priority=2
const sampleProcesses = [
  { name: 'P1', arrival: 0, burst: 8, priority: 3 },
  { name: 'P2', arrival: 1, burst: 4, priority: 1 },
  { name: 'P3', arrival: 2, burst: 9, priority: 4 },
  { name: 'P4', arrival: 3, burst: 5, priority: 2 },
];

// Another classic example for verification
// From Tanenbaum Modern Operating Systems
const tanenbaumProcesses = [
  { name: 'P1', arrival: 0, burst: 10, priority: 3 },
  { name: 'P2', arrival: 1, burst: 1, priority: 1 },
  { name: 'P3', arrival: 2, burst: 2, priority: 2 },
  { name: 'P4', arrival: 3, burst: 1, priority: 4 },
  { name: 'P5', arrival: 4, burst: 5, priority: 5 },
];

// Simple case for manual verification
const simpleProcesses = [
  { name: 'P1', arrival: 0, burst: 5, priority: 1 },
  { name: 'P2', arrival: 0, burst: 3, priority: 2 },
];

console.log('--- FCFS ---');
{
  const r = SimCore.runFCFS(sampleProcesses);
  // Timeline: P1(0-8), P2(8-12), P3(12-21), P4(21-26)
  assertEqual(r.timeline.length, 4, 'FCFS: 4 timeline entries');
  assertEqual(r.timeline[0].pid, 'P1', 'FCFS: first is P1');
  assertEqual(r.timeline[0].start, 0, 'FCFS: P1 starts at 0');
  assertEqual(r.timeline[0].end, 8, 'FCFS: P1 ends at 8');
  assertEqual(r.timeline[1].pid, 'P2', 'FCFS: second is P2');
  assertEqual(r.timeline[1].start, 8, 'FCFS: P2 starts at 8');
  assertEqual(r.timeline[3].end, 26, 'FCFS: last ends at 26');

  // Metrics
  // P1: wait=0, turnaround=8, response=0
  // P2: wait=7 (8-1), turnaround=11 (12-1), response=7
  // P3: wait=10 (12-2), turnaround=19 (21-2), response=10
  // P4: wait=18 (21-3), turnaround=23 (26-3), response=18
  assertClose(r.metrics.P1.waiting, 0, 0.01, 'FCFS: P1 waiting');
  assertClose(r.metrics.P2.waiting, 7, 0.01, 'FCFS: P2 waiting');
  assertClose(r.metrics.P3.waiting, 10, 0.01, 'FCFS: P3 waiting');
  assertClose(r.metrics.P4.waiting, 18, 0.01, 'FCFS: P4 waiting');
  assertClose(r.avg.waiting, (0 + 7 + 10 + 18) / 4, 0.01, 'FCFS: avg waiting');
  assertClose(r.avg.turnaround, (8 + 11 + 19 + 23) / 4, 0.01, 'FCFS: avg turnaround');
  assertClose(r.avg.response, (0 + 7 + 10 + 18) / 4, 0.01, 'FCFS: avg response');
  assertEqual(r.contextSwitches, 3, 'FCFS: 3 context switches');
}

console.log('--- SJF (non-preemptive) ---');
{
  const r = SimCore.runSJF(sampleProcesses);
  // At t=0: only P1 available -> runs 0-8
  // At t=8: P2(b=4), P3(b=9), P4(b=5) available -> shortest is P2 (4) -> 8-12
  // Then P4 (5) -> 12-17, then P3 (9) -> 17-26
  assertEqual(r.timeline[0].pid, 'P1', 'SJF: first P1');
  assertEqual(r.timeline[1].pid, 'P2', 'SJF: second P2');
  assertEqual(r.timeline[2].pid, 'P4', 'SJF: third P4');
  assertEqual(r.timeline[3].pid, 'P3', 'SJF: fourth P3');
  assertEqual(r.timeline[3].end, 26, 'SJF: ends at 26');

  // P1: wait=0, turnaround=8, response=0
  // P2: wait=7 (8-1), turnaround=11, response=7
  // P4: wait=9 (12-3), turnaround=14, response=9
  // P3: wait=15 (17-2), turnaround=24, response=15
  assertClose(r.avg.waiting, (0 + 7 + 9 + 15) / 4, 0.01, 'SJF: avg waiting');
  assertClose(r.avg.turnaround, (8 + 11 + 14 + 24) / 4, 0.01, 'SJF: avg turnaround');
  assertClose(r.avg.response, (0 + 7 + 9 + 15) / 4, 0.01, 'SJF: avg response');
  assertEqual(r.contextSwitches, 3, 'SJF: 3 context switches');
}

console.log('--- SRTF (preemptive) ---');
  {
    const r = SimCore.runSRTF(sampleProcesses);
    // SRTF should have lower avg waiting than SJF
    assertClose(r.avg.waiting, 6.5, 0.5, 'SRTF: avg waiting ~6.5 (textbook value)');
    // Timeline should have more entries due to preemption
    assert(r.timeline.length > 4, 'SRTF: more timeline entries due to preemption');
    assertEqual(r.timeline[0].pid, 'P1', 'SRTF: starts with P1');
    // Context switches: 5 timeline entries = max 4 switches (P1->P2, P2->P4, P4->P1, P1->P3)
    assert(r.contextSwitches >= 4, 'SRTF: 4 context switches');
  }

console.log('--- Round Robin (quantum=2) ---');
  {
    const r = SimCore.runRR(sampleProcesses, 2);
    // With quantum=2, many context switches
    assert(r.timeline.length > 10, 'RR: many timeline entries');
    assertEqual(r.timeline[0].pid, 'P1', 'RR: starts with P1');
    assertEqual(r.timeline[0].end - r.timeline[0].start, 2, 'RR: quantum=2');
    // All processes should complete
    const completed = new Set(r.timeline.map(e => e.pid));
    assertEqual(completed.size, 4, 'RR: all 4 processes completed');
    // Avg waiting for this process set with RR q=2 is 12.75
    assertClose(r.avg.waiting, 12.75, 0.01, 'RR: avg waiting = 12.75');
    assert(r.contextSwitches > 10, 'RR: many context switches');
  }

console.log('--- Round Robin (quantum=4) ---');
{
  const r = SimCore.runRR(sampleProcesses, 4);
  assert(r.timeline.length > 4, 'RR q=4: multiple entries');
  assert(r.contextSwitches < SimCore.runRR(sampleProcesses, 2).contextSwitches, 'RR q=4: fewer switches than q=2');
}

console.log('--- Priority (non-preemptive, lower=higher priority) ---');
{
  const r = SimCore.runPriority(sampleProcesses);
  // At t=0: only P1 -> runs 0-8
  // At t=8: P2(pri=1), P3(pri=4), P4(pri=2) -> highest priority (lowest num) is P2 -> 8-12
  // Then P4(pri=2) -> 12-17, then P3(pri=4) -> 17-26
  assertEqual(r.timeline[0].pid, 'P1', 'Priority: first P1');
  assertEqual(r.timeline[1].pid, 'P2', 'Priority: second P2 (highest priority)');
  assertEqual(r.timeline[2].pid, 'P4', 'Priority: third P4');
  assertEqual(r.timeline[3].pid, 'P3', 'Priority: fourth P3');
  assertEqual(r.timeline[3].end, 26, 'Priority: ends at 26');
  assertEqual(r.contextSwitches, 3, 'Priority: 3 context switches');
}

console.log('--- Simple case FCFS ---');
{
  const r = SimCore.runFCFS(simpleProcesses);
  // P1: 0-5, P2: 5-8
  assertEqual(r.timeline.length, 2, 'Simple FCFS: 2 entries');
  assertEqual(r.timeline[0].pid, 'P1', 'Simple FCFS: P1 first');
  assertEqual(r.timeline[1].pid, 'P2', 'Simple FCFS: P2 second');
  assertClose(r.metrics.P1.waiting, 0, 0.01, 'Simple FCFS: P1 wait=0');
  assertClose(r.metrics.P2.waiting, 5, 0.01, 'Simple FCFS: P2 wait=5');
  assertClose(r.avg.waiting, 2.5, 0.01, 'Simple FCFS: avg wait=2.5');
}

console.log('--- Simple case SJF ---');
{
  const r = SimCore.runSJF(simpleProcesses);
  // Both arrive at 0, shorter burst (P2=3) runs first
  assertEqual(r.timeline[0].pid, 'P2', 'Simple SJF: P2 first (shorter burst)');
  assertEqual(r.timeline[1].pid, 'P1', 'Simple SJF: P1 second');
  assertClose(r.metrics.P2.waiting, 0, 0.01, 'Simple SJF: P2 wait=0');
  assertClose(r.metrics.P1.waiting, 3, 0.01, 'Simple SJF: P1 wait=3');
  assertClose(r.avg.waiting, 1.5, 0.01, 'Simple SJF: avg wait=1.5 (better than FCFS)');
}

console.log('\n=== Race Condition Tests ===\n');

console.log('--- No Lock (lost update) ---');
  {
    // With fixed seed, we should get deterministic lost update
    const r = SimCore.runRaceNone(5, 42);
    assertEqual(r.expectedValue, 10, 'Race none: expected 10 (5*2)');
    assert(r.finalValue < r.expectedValue, 'Race none: lost update occurred (final < expected)');
    assertEqual(r.lostUpdate, true, 'Race none: lostUpdate flag is true');
    // Steps should be 5*2*3 = 30 (each increment = LOAD, ADD, STORE)
    assertEqual(r.steps.length, 30, 'Race none: 30 steps (5 increments * 2 threads * 3 ops)');
    // Check that each thread's actions follow LOAD -> ADD -> STORE sequence
    const thread0Actions = r.steps.filter(s => s.thread === 0).map(s => s.action);
    const thread1Actions = r.steps.filter(s => s.thread === 1).map(s => s.action);
    const expectedPattern = ['LOAD', 'ADD', 'STORE', 'LOAD', 'ADD', 'STORE', 'LOAD', 'ADD', 'STORE', 'LOAD', 'ADD', 'STORE', 'LOAD', 'ADD', 'STORE'];
    assertArrayEqual(thread0Actions, expectedPattern, 'Race none: thread 0 follows LOAD-ADD-STORE pattern');
    assertArrayEqual(thread1Actions, expectedPattern, 'Race none: thread 1 follows LOAD-ADD-STORE pattern');
  }

console.log('--- Synchronized (mutex) ---');
{
  const r = SimCore.runRaceSynchronized(5);
  assertEqual(r.expectedValue, 10, 'Race sync: expected 10');
  assertEqual(r.finalValue, 10, 'Race sync: final = expected (no lost update)');
  assertEqual(r.lostUpdate, false, 'Race sync: lostUpdate flag is false');
  // Each increment is atomic (3 steps), 10 increments = 30 steps
  assertEqual(r.steps.length, 30, 'Race sync: 30 steps');
  // No BLOCKED actions in this simplified model
  const hasBlocked = r.steps.some(s => s.action === 'BLOCKED');
  assertEqual(hasBlocked, false, 'Race sync: no BLOCKED in simplified model');
}

console.log('--- AtomicInteger (CAS) ---');
{
  const r = SimCore.runRaceAtomic(5, 42);
  assertEqual(r.expectedValue, 10, 'Race atomic: expected 10');
  assertEqual(r.finalValue, 10, 'Race atomic: final = expected (no lost update)');
  assertEqual(r.lostUpdate, false, 'Race atomic: lostUpdate flag is false');
  // Should have CAS_SUCCESS and CAS_RETRY actions
  const hasCasSuccess = r.steps.some(s => s.action === 'CAS_SUCCESS');
  const hasCasRetry = r.steps.some(s => s.action === 'CAS_RETRY');
  assertEqual(hasCasSuccess, true, 'Race atomic: has CAS_SUCCESS');
  assertEqual(hasCasRetry, true, 'Race atomic: has CAS_RETRY (with seed 42, 70% success)');
  assertEqual(r.finalValue, r.expectedValue, 'Race atomic: always correct despite retries');
}

console.log('--- Race with different increments ---');
{
  const r1 = SimCore.runRaceNone(1, 123);
  assertEqual(r1.expectedValue, 2, 'Race 1 inc: expected 2');
  assert(r1.finalValue <= 2, 'Race 1 inc: final <= expected');

  const r2 = SimCore.runRaceSynchronized(10);
  assertEqual(r2.expectedValue, 20, 'Race sync 10 inc: expected 20');
  assertEqual(r2.finalValue, 20, 'Race sync 10 inc: final = expected');

  const r3 = SimCore.runRaceAtomic(3, 999);
  assertEqual(r3.expectedValue, 6, 'Race atomic 3 inc: expected 6');
  assertEqual(r3.finalValue, 6, 'Race atomic 3 inc: final = expected');
}

console.log('--- Deterministic with same seed ---');
{
  const r1 = SimCore.runRaceNone(5, 42);
  const r2 = SimCore.runRaceNone(5, 42);
  assertEqual(r1.finalValue, r2.finalValue, 'Race none: same seed gives same result');
  assertEqual(r1.steps.length, r2.steps.length, 'Race none: same seed gives same step count');
  for (let i = 0; i < r1.steps.length; i++) {
    assertEqual(r1.steps[i].action, r2.steps[i].action, 'Race none: step ' + i + ' action matches');
    assertEqual(r1.steps[i].thread, r2.steps[i].thread, 'Race none: step ' + i + ' thread matches');
  }
}

console.log('\n=== Deadlock Detection Tests ===\n');

console.log('--- Transfer scenario: deadlock detected ---');
{
  const s = SimCore.DEADLOCK_SCENARIOS.transfer;
  const r = SimCore.detectDeadlock(s);
  assertEqual(r.deadlock, true, 'Deadlock: transfer deadlock detected');
  assert(r.cycle !== null, 'Deadlock: cycle is not null');
  assertEqual(r.cycle[0], r.cycle[r.cycle.length - 1], 'Deadlock: cycle is closed (first === last)');
  // cycle alternates thread-lock-thread-lock-...-thread
  assert(r.cycle.length >= 5, 'Deadlock: cycle has at least 5 nodes');
  assertEqual(SimCore.formatJstack({ cycle: r.cycle, nodes: s.nodes, edges: s.edges }).indexOf('Found one Java-level deadlock'), 0, 'Deadlock: jstack starts with header');
}

console.log('--- Dining philosophers: deadlock detected ---');
{
  const s = SimCore.DEADLOCK_SCENARIOS.dining;
  const r = SimCore.detectDeadlock(s);
  assertEqual(r.deadlock, true, 'Deadlock: dining deadlock detected');
  assert(r.cycle !== null, 'Deadlock: dining cycle is not null');
  assertEqual(r.cycle[0], r.cycle[r.cycle.length - 1], 'Deadlock: dining cycle closed');
}

console.log('--- No deadlock graph ---');
{
  const graph = {
    nodes: [
      { id: 'T1', type: 'thread', label: 'T1' },
      { id: 'T2', type: 'thread', label: 'T2' },
      { id: 'L1', type: 'lock', label: 'L1' },
      { id: 'L2', type: 'lock', label: 'L2' },
    ],
    edges: [
      { from: 'L1', to: 'T1', type: 'assign' },
      { from: 'T1', to: 'L2', type: 'request' },
      { from: 'L2', to: 'T2', type: 'assign' },
      // T2 holds L2 but does NOT wait for L1 -> no cycle
    ],
  };
  const r = SimCore.detectDeadlock(graph);
  assertEqual(r.deadlock, false, 'Deadlock: no cycle => no deadlock');
  assertEqual(r.cycle, null, 'Deadlock: cycle is null when no deadlock');
}

console.log('--- Fix: lock ordering breaks transfer deadlock ---');
{
  const s = SimCore.DEADLOCK_SCENARIOS.transfer;
  const fixed = SimCore.applyFix(s, 'lock-ordering');
  const r = SimCore.detectDeadlock(fixed);
  assertEqual(r.deadlock, false, 'Deadlock: lock-ordering resolves transfer deadlock');
}

console.log('--- Fix: tryLock breaks transfer deadlock ---');
{
  const s = SimCore.DEADLOCK_SCENARIOS.transfer;
  const fixed = SimCore.applyFix(s, 'trylock');
  const r = SimCore.detectDeadlock(fixed);
  assertEqual(r.deadlock, false, 'Deadlock: tryLock resolves transfer deadlock');
}

console.log('--- Fix functions do not mutate input ---');
{
  const s = SimCore.DEADLOCK_SCENARIOS.transfer;
  const before = JSON.stringify(s.edges);
  SimCore.applyFix(s, 'lock-ordering');
  SimCore.applyFix(s, 'trylock');
  assertEqual(JSON.stringify(s.edges), before, 'Deadlock: applyFix does not mutate original edges');
}

console.log('\n=== Page Replacement Tests ===\n');

console.log('--- FIFO basic ---');
{
  // Classic example: 7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1 with 3 frames = 15 faults (textbook)
  const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  const r = SimCore.runFIFO(refs, 3);
  assertEqual(r.totalFaults, 15, 'FIFO: textbook example = 15 faults');
  assertEqual(r.totalHits, 5, 'FIFO: textbook example = 5 hits');
  assertEqual(r.totalRefs, 20, 'FIFO: 20 references');
}

console.log('--- FIFO Belady anomaly ---');
{
  // Belady's anomaly: 1,2,3,4,1,2,5,1,2,3,4,5
  // 3 frames = 9 faults, 4 frames = 10 faults
  const beladyRefs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  const r3 = SimCore.runFIFO(beladyRefs, 3);
  const r4 = SimCore.runFIFO(beladyRefs, 4);
  assertEqual(r3.totalFaults, 9, 'FIFO Belady: 3 frames = 9 faults');
  assertEqual(r4.totalFaults, 10, 'FIFO Belady: 4 frames = 10 faults');
  assert(r4.totalFaults > r3.totalFaults, 'FIFO Belady: more frames → more faults (anomaly confirmed)');
}

console.log('--- LRU basic ---');
{
  const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  const r = SimCore.runLRU(refs, 3);
  // LRU should have fewer faults than FIFO for this sequence
  const fifo = SimCore.runFIFO(refs, 3);
  assert(r.totalFaults <= fifo.totalFaults, 'LRU: faults <= FIFO for this sequence');
  assertEqual(r.totalRefs, 20, 'LRU: 20 references');
}

console.log('--- LRU Belady (no anomaly) ---');
{
  // LRU should NOT exhibit Belady anomaly
  const beladyRefs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  const r3 = SimCore.runLRU(beladyRefs, 3);
  const r4 = SimCore.runLRU(beladyRefs, 4);
  assert(r4.totalFaults <= r3.totalFaults, 'LRU Belady: 4 frames <= 3 frames (no anomaly)');
}

console.log('--- Clock (Second Chance) ---');
{
  const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  const r = SimCore.runClock(refs, 3);
  assertEqual(r.totalRefs, 20, 'Clock: 20 references');
  assert(r.totalFaults > 0, 'Clock: has faults');
  // Clock should perform similarly to LRU (often same or slightly worse)
  const lru = SimCore.runLRU(refs, 3);
  // Clock may have same or slightly more faults than LRU
  assert(r.totalFaults >= lru.totalFaults - 2, 'Clock: faults close to LRU');
}

console.log('--- Clock Belady (may exhibit anomaly) ---');
{
  const beladyRefs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  const r3 = SimCore.runClock(beladyRefs, 3);
  const r4 = SimCore.runClock(beladyRefs, 4);
  // Clock (Second Chance) can exhibit Belady anomaly in some cases (not a stack algorithm)
  // Just verify both run without error and produce reasonable results
  assert(r3.totalFaults > 0 && r4.totalFaults > 0, 'Clock Belady: both produce faults');
  assertEqual(r3.totalRefs, 12, 'Clock Belady: 3 frames = 12 refs');
  assertEqual(r4.totalRefs, 12, 'Clock Belady: 4 frames = 12 refs');
}

console.log('--- OPT (Optimal) ---');
{
  const refs = [7, 0, 1, 2, 0, 3, 0, 4, 2, 3, 0, 3, 2, 1, 2, 0, 1, 7, 0, 1];
  const r = SimCore.runOPT(refs, 3);
  // OPT should have the minimum possible faults
  const fifo = SimCore.runFIFO(refs, 3);
  const lru = SimCore.runLRU(refs, 3);
  const clock = SimCore.runClock(refs, 3);
  assert(r.totalFaults <= fifo.totalFaults, 'OPT: faults <= FIFO');
  assert(r.totalFaults <= lru.totalFaults, 'OPT: faults <= LRU');
  assert(r.totalFaults <= clock.totalFaults, 'OPT: faults <= Clock');
  assertEqual(r.totalRefs, 20, 'OPT: 20 references');
}

console.log('--- OPT Belady (no anomaly) ---');
{
  const beladyRefs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  const r3 = SimCore.runOPT(beladyRefs, 3);
  const r4 = SimCore.runOPT(beladyRefs, 4);
  assert(r4.totalFaults <= r3.totalFaults, 'OPT Belady: 4 frames <= 3 frames (no anomaly)');
}

console.log('--- runAllPaging comparison ---');
{
  const refs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
  const all = SimCore.runAllPaging(refs, 3);
  assert(all.fifo.totalFaults === 9, 'runAllPaging: FIFO = 9');
  assert(all.lru.totalFaults === 10, 'runAllPaging: LRU = 10 (for this sequence)');
  assert(all.clock.totalFaults === 9, 'runAllPaging: Clock = 9');
  assert(all.opt.totalFaults <= 9, 'runAllPaging: OPT <= 9');
  assert(all.opt.totalFaults <= all.lru.totalFaults, 'runAllPaging: OPT <= LRU');
  assert(all.opt.totalFaults <= all.clock.totalFaults, 'runAllPaging: OPT <= Clock');
}

console.log('--- Step structure validation ---');
{
  const refs = [1, 2, 3, 4, 1, 2];
  const r = SimCore.runFIFO(refs, 3);
  assertEqual(r.steps.length, 6, 'FIFO: 6 steps for 6 refs');
  for (let i = 0; i < r.steps.length; i++) {
    const s = r.steps[i];
    assertEqual(s.step, i, 'FIFO step ' + i + ': step index matches');
    assertEqual(s.page, refs[i], 'FIFO step ' + i + ': page matches ref');
    assertEqual(s.frames.length, 3, 'FIFO step ' + i + ': 3 frames');
    assert(typeof s.hit === 'boolean', 'FIFO step ' + i + ': hit is boolean');
    assert(typeof s.victimIndex === 'number', 'FIFO step ' + i + ': victimIndex is number');
    assert(typeof s.pageFaults === 'number', 'FIFO step ' + i + ': pageFaults is number');
    assert(s.pageFaults >= 0, 'FIFO step ' + i + ': pageFaults non-negative');
    if (i > 0) assert(s.pageFaults >= r.steps[i-1].pageFaults, 'FIFO step ' + i + ': faults non-decreasing');
  }
}

console.log('--- Frame contents validation ---');
{
  // Simple case: 1,2,3 with 3 frames
  const refs = [1, 2, 3];
  const r = SimCore.runFIFO(refs, 3);
  // Step 0: [1, -, -] fault
  assertEqual(r.steps[0].frames[0], 1, 'Frame 0 after step 0 = 1');
  assertEqual(r.steps[0].frames[1], -1, 'Frame 1 after step 0 = empty');
  assertEqual(r.steps[0].frames[2], -1, 'Frame 2 after step 0 = empty');
  assertEqual(r.steps[0].hit, false, 'Step 0: miss');
  // Step 1: [1, 2, -] fault
  assertEqual(r.steps[1].frames[0], 1, 'Frame 0 after step 1 = 1');
  assertEqual(r.steps[1].frames[1], 2, 'Frame 1 after step 1 = 2');
  assertEqual(r.steps[1].hit, false, 'Step 1: miss');
  // Step 2: [1, 2, 3] fault
  assertEqual(r.steps[2].frames[0], 1, 'Frame 0 after step 2 = 1');
  assertEqual(r.steps[2].frames[1], 2, 'Frame 1 after step 2 = 2');
  assertEqual(r.steps[2].frames[2], 3, 'Frame 2 after step 2 = 3');
  assertEqual(r.steps[2].hit, false, 'Step 2: miss');
  assertEqual(r.totalFaults, 3, 'Total faults = 3');
}

console.log('--- Hit detection ---');
{
  const refs = [1, 2, 1, 3];
  const r = SimCore.runFIFO(refs, 3);
  // Step 0: 1 -> miss
  assertEqual(r.steps[0].hit, false, 'Step 0 (1): miss');
  // Step 1: 2 -> miss
  assertEqual(r.steps[1].hit, false, 'Step 1 (2): miss');
  // Step 2: 1 -> hit (1 is in frame 0)
  assertEqual(r.steps[2].hit, true, 'Step 2 (1): hit');
  // Step 3: 3 -> miss (frames: [1,2,-] -> [1,2,3])
  assertEqual(r.steps[3].hit, false, 'Step 3 (3): miss');
  assertEqual(r.totalFaults, 3, 'Total faults = 3');
  assertEqual(r.totalHits, 1, 'Total hits = 1');
}

console.log('--- Victim index tracking ---');
{
  const refs = [1, 2, 3, 4]; // 4th reference causes replacement in 3 frames
  const r = SimCore.runFIFO(refs, 3);
  // Steps 0-2: fill empty frames, victimIndex = frame index
  assertEqual(r.steps[0].victimIndex, 0, 'Step 0: victim = frame 0 (empty)');
  assertEqual(r.steps[1].victimIndex, 1, 'Step 1: victim = frame 1 (empty)');
  assertEqual(r.steps[2].victimIndex, 2, 'Step 2: victim = frame 2 (empty)');
  // Step 3: replace oldest (frame 0, which has page 1)
  assertEqual(r.steps[3].victimIndex, 0, 'Step 3: victim = frame 0 (oldest)');
  assertEqual(r.steps[3].frames[0], 4, 'Step 3: frame 0 now has page 4');
}

console.log('--- LRU recency tracking ---');
{
  const refs = [1, 2, 3, 1, 4]; // 1 is referenced again before 4
  const r = SimCore.runLRU(refs, 3);
  // Step 0: 1 -> [1,-,-] miss
  // Step 1: 2 -> [1,2,-] miss
  // Step 2: 3 -> [1,2,3] miss
  // Step 3: 1 -> hit (1 is MRU now)
  assertEqual(r.steps[3].hit, true, 'Step 3 (1): hit');
  // Step 4: 4 -> replace LRU (2), frames become [1,4,3] or [1,3,4] depending on implementation
  assertEqual(r.steps[4].hit, false, 'Step 4 (4): miss');
  // 2 should be replaced (it's LRU)
  const has2 = r.steps[4].frames.includes(2);
  assertEqual(has2, false, 'Step 4: page 2 replaced (was LRU)');
}

console.log('--- Clock reference bits ---');
{
  const refs = [1, 2, 3, 4, 1, 2];
  const r = SimCore.runClock(refs, 3);
  assert(r.steps[0].refBits, 'Clock step 0 has refBits');
  assertEqual(r.steps[0].refBits.length, 3, 'Clock refBits length = 3');
  // After step 0 (page 1 loaded to frame 0), refBits[0] should be 1
  assertEqual(r.steps[0].refBits[0], 1, 'Clock step 0: frame 0 ref bit = 1');
}

console.log('--- OPT farthest next use ---');
{
  // Sequence where OPT choice is clear: 1,2,3,4,1,2,5
  // With 3 frames:
  // 1,2,3 loaded (3 faults)
  // 4: replace 3 (next use of 1 is at 4, 2 at 5, 3 never) -> [1,2,4] fault
  // 1: hit
  // 2: hit
  // 5: replace 4 (1 at 6?, 2 at 6?, 4 never) -> [1,2,5] fault
  const refs = [1, 2, 3, 4, 1, 2, 5];
  const r = SimCore.runOPT(refs, 3);
  assertEqual(r.steps[3].hit, false, 'OPT step 3 (4): miss');
  // At step 3, should replace 3 (never used again)
  assertEqual(r.steps[3].frames.includes(3), false, 'OPT step 3: page 3 replaced');
  assertEqual(r.steps[4].hit, true, 'OPT step 4 (1): hit');
  assertEqual(r.steps[5].hit, true, 'OPT step 5 (2): hit');
  assertEqual(r.steps[6].hit, false, 'OPT step 6 (5): miss');
}

console.log('--- Edge cases for paging ---');
{
  // Single frame
  const r1 = SimCore.runFIFO([1, 2, 1, 2], 1);
  assertEqual(r1.totalFaults, 4, 'FIFO 1 frame: all misses');
  
  // Single reference
  const r2 = SimCore.runFIFO([42], 3);
  assertEqual(r2.totalFaults, 1, 'FIFO single ref: 1 fault');
  assertEqual(r2.totalHits, 0, 'FIFO single ref: 0 hits');
  
  // All same page
  const r3 = SimCore.runFIFO([5, 5, 5, 5], 3);
  assertEqual(r3.totalFaults, 1, 'FIFO same page: 1 fault');
  assertEqual(r3.totalHits, 3, 'FIFO same page: 3 hits');
  
  // Empty refs
  const r4 = SimCore.runFIFO([], 3);
  assertEqual(r4.totalFaults, 0, 'FIFO empty refs: 0 faults');
  assertEqual(r4.totalHits, 0, 'FIFO empty refs: 0 hits');
  assertEqual(r4.totalRefs, 0, 'FIFO empty refs: 0 refs');
}

console.log('\n=== Integration Tests ===\n');
console.log('--- runScheduling dispatcher ---');
{
  const fcfs = SimCore.runScheduling('fcfs', sampleProcesses);
  const sjf = SimCore.runScheduling('sjf', sampleProcesses);
  const srtf = SimCore.runScheduling('srtf', sampleProcesses);
  const rr = SimCore.runScheduling('rr', sampleProcesses, { quantum: 3 });
  const priority = SimCore.runScheduling('priority', sampleProcesses);

  assert(fcfs.timeline.length > 0, 'Dispatcher: FCFS works');
  assert(sjf.timeline.length > 0, 'Dispatcher: SJF works');
  assert(srtf.timeline.length > 0, 'Dispatcher: SRTF works');
  assert(rr.timeline.length > 0, 'Dispatcher: RR works');
  assert(priority.timeline.length > 0, 'Dispatcher: Priority works');

  try {
    SimCore.runScheduling('unknown', sampleProcesses);
    assert(false, 'Dispatcher: should throw for unknown algorithm');
  } catch (e) {
    assert(true, 'Dispatcher: throws for unknown algorithm');
  }
}

console.log('--- runRace dispatcher ---');
{
  const none = SimCore.runRace('none', 3, { seed: 1 });
  const sync = SimCore.runRace('synchronized', 3);
  const atomic = SimCore.runRace('atomic', 3, { seed: 1 });

  assert(none.steps.length > 0, 'Dispatcher: none works');
  assert(sync.steps.length > 0, 'Dispatcher: synchronized works');
  assert(atomic.steps.length > 0, 'Dispatcher: atomic works');

  try {
    SimCore.runRace('unknown', 3);
    assert(false, 'Dispatcher: should throw for unknown mode');
  } catch (e) {
    assert(true, 'Dispatcher: throws for unknown mode');
  }
}

console.log('--- runPaging dispatcher ---');
{
  const refs = [1, 2, 3, 4, 1, 2];
  const fifo = SimCore.runPaging('fifo', refs, 3);
  const lru = SimCore.runPaging('lru', refs, 3);
  const clock = SimCore.runPaging('clock', refs, 3);
  const opt = SimCore.runPaging('opt', refs, 3);

  assert(fifo.steps.length > 0, 'Dispatcher: FIFO works');
  assert(lru.steps.length > 0, 'Dispatcher: LRU works');
  assert(clock.steps.length > 0, 'Dispatcher: Clock works');
  assert(opt.steps.length > 0, 'Dispatcher: OPT works');

  try {
    SimCore.runPaging('unknown', refs, 3);
    assert(false, 'Dispatcher: should throw for unknown paging algorithm');
  } catch (e) {
    assert(true, 'Dispatcher: throws for unknown paging algorithm');
  }
}

console.log('\n=== TCP Handshake & TIME_WAIT Tests ===\n');

console.log('--- tcpNextState basic transitions ---');
{
  assertEqual(SimCore.tcpNextState('CLOSED', 'APP_SEND_SYN'), 'SYN_SENT', 'CLOSED + APP_SEND_SYN = SYN_SENT');
  assertEqual(SimCore.tcpNextState('CLOSED', 'APP_LISTEN'), 'LISTEN', 'CLOSED + APP_LISTEN = LISTEN');
  assertEqual(SimCore.tcpNextState('LISTEN', 'RCV_SYN'), 'SYN_RECEIVED', 'LISTEN + RCV_SYN = SYN_RECEIVED');
  assertEqual(SimCore.tcpNextState('SYN_SENT', 'RCV_SYN_ACK'), 'ESTABLISHED', 'SYN_SENT + RCV_SYN_ACK = ESTABLISHED');
  assertEqual(SimCore.tcpNextState('SYN_RECEIVED', 'RCV_ACK'), 'ESTABLISHED', 'SYN_RECEIVED + RCV_ACK = ESTABLISHED');
  assertEqual(SimCore.tcpNextState('ESTABLISHED', 'APP_SEND_FIN'), 'FIN_WAIT_1', 'ESTABLISHED + APP_SEND_FIN = FIN_WAIT_1');
  assertEqual(SimCore.tcpNextState('ESTABLISHED', 'RCV_FIN'), 'CLOSE_WAIT', 'ESTABLISHED + RCV_FIN = CLOSE_WAIT');
  assertEqual(SimCore.tcpNextState('FIN_WAIT_1', 'RCV_ACK'), 'FIN_WAIT_2', 'FIN_WAIT_1 + RCV_ACK = FIN_WAIT_2');
  assertEqual(SimCore.tcpNextState('FIN_WAIT_2', 'RCV_FIN'), 'TIME_WAIT', 'FIN_WAIT_2 + RCV_FIN = TIME_WAIT');
  assertEqual(SimCore.tcpNextState('CLOSE_WAIT', 'APP_SEND_FIN'), 'LAST_ACK', 'CLOSE_WAIT + APP_SEND_FIN = LAST_ACK');
  assertEqual(SimCore.tcpNextState('LAST_ACK', 'RCV_ACK'), 'CLOSED', 'LAST_ACK + RCV_ACK = CLOSED');
  assertEqual(SimCore.tcpNextState('TIME_WAIT', 'TIMEOUT_2MSL'), 'CLOSED', 'TIME_WAIT + TIMEOUT_2MSL = CLOSED');
  assertEqual(SimCore.tcpNextState('FIN_WAIT_1', 'RCV_FIN'), 'CLOSING', 'FIN_WAIT_1 + RCV_FIN = CLOSING (simultaneous)');
  assertEqual(SimCore.tcpNextState('CLOSING', 'RCV_ACK'), 'TIME_WAIT', 'CLOSING + RCV_ACK = TIME_WAIT');
}

console.log('--- tcpFlagsToString ---');
{
  assertEqual(SimCore.tcpFlagsToString({SYN:true,ACK:false,FIN:false,RST:false,PSH:false,URG:false}), 'SYN', 'Flags: SYN only');
  assertEqual(SimCore.tcpFlagsToString({SYN:true,ACK:true,FIN:false,RST:false,PSH:false,URG:false}), 'SYN,ACK', 'Flags: SYN+ACK (implementation order)');
  assertEqual(SimCore.tcpFlagsToString({SYN:false,ACK:true,FIN:false,RST:false,PSH:false,URG:false}), 'ACK', 'Flags: ACK only');
  assertEqual(SimCore.tcpFlagsToString({SYN:false,ACK:true,FIN:true,RST:false,PSH:false,URG:false}), 'ACK,FIN', 'Flags: FIN+ACK (alphabetical)');
  assertEqual(SimCore.tcpFlagsToString({SYN:false,ACK:true,FIN:true,RST:false,PSH:true,URG:false}), 'ACK,FIN,PSH', 'Flags: FIN+ACK+PSH (alphabetical)');
  assertEqual(SimCore.tcpFlagsToString({SYN:false,ACK:false,FIN:false,RST:false,PSH:false,URG:false}), '—', 'Flags: none');
}

console.log('--- runTcpConnection: 3-way handshake + 4-way close (no data) ---');
{
  const r = SimCore.runTcpConnection({ clientIsn: 1000, serverIsn: 5000, dataBytes: 0 });
  // Steps: server LISTEN, client SYN, server SYN-ACK, client ACK, server ACK, client FIN, server ACK, server FIN, client ACK, client TIMEOUT, server TIMEOUT
  assert(r.steps.length >= 10, 'TCP: has at least 10 steps');
  
  // Check handshake sequence
  assertEqual(r.steps[0].action, 'APP_LISTEN', 'Step 0: server LISTEN');
  assertEqual(r.steps[1].action, 'SEND_SYN', 'Step 1: client SYN');
  assertEqual(r.steps[1].segment.flags.SYN, true, 'Step 1: SYN flag');
  assertEqual(r.steps[1].segment.seq, 1000, 'Step 1: client ISN = 1000');
  
  assertEqual(r.steps[2].action, 'SEND_SYN_ACK', 'Step 2: server SYN-ACK');
  assertEqual(r.steps[2].segment.flags.SYN, true, 'Step 2: SYN flag');
  assertEqual(r.steps[2].segment.flags.ACK, true, 'Step 2: ACK flag');
  assertEqual(r.steps[2].segment.seq, 5000, 'Step 2: server ISN = 5000');
  assertEqual(r.steps[2].segment.ack, 1001, 'Step 2: ack = client ISN + 1');
  
  assertEqual(r.steps[3].action, 'SEND_ACK', 'Step 3: client ACK');
  assertEqual(r.steps[3].segment.flags.ACK, true, 'Step 3: ACK flag');
  assertEqual(r.steps[3].segment.ack, 5001, 'Step 3: ack = server ISN + 1');
  
  assertEqual(r.steps[4].action, 'RCV_ACK', 'Step 4: server receives ACK');
  
  // Check close sequence - find steps by action since order may vary
  const finClient = r.steps.find(s => s.action === 'SEND_FIN' && s.actor === 'client');
  const ackServer = r.steps.find(s => s.action === 'SEND_ACK_FOR_FIN' && s.actor === 'server');
  const finServer = r.steps.find(s => s.action === 'SEND_FIN' && s.actor === 'server');
  const ackClient = r.steps.find(s => s.action === 'SEND_ACK_FOR_FIN' && s.actor === 'client');
  const timeoutClient = r.steps.find(s => s.action === 'TIMEOUT_2MSL' && s.actor === 'client');
  const timeoutServer = r.steps.find(s => s.action === 'TIMEOUT_2MSL' && s.actor === 'server');
  
  assert(finClient, 'TCP: client sends FIN');
  assertEqual(finClient.segment.flags.FIN, true, 'Client FIN: FIN flag');
  assertEqual(finClient.segment.seq, 1001, 'Client FIN: seq = 1001 (after handshake)');
  
  assert(ackServer, 'TCP: server ACKs client FIN');
  assertEqual(ackServer.segment.ack, 1002, 'Server ACK: ack = FIN seq + 1');
  
  assert(finServer, 'TCP: server sends FIN');
  assertEqual(finServer.segment.flags.FIN, true, 'Server FIN: FIN flag');
  assertEqual(finServer.segment.seq, 5001, 'Server FIN: seq = 5001');
  
  assert(ackClient, 'TCP: client ACKs server FIN');
  assertEqual(ackClient.segment.ack, 5002, 'Client ACK: ack = server FIN seq + 1');
  
  // TIME_WAIT - only client (active closer) enters TIME_WAIT in normal close
  assert(timeoutClient, 'TCP: client TIMEOUT_2MSL');
  // Server goes LAST_ACK -> CLOSED directly, no TIME_WAIT
  const serverClosed = r.steps.find(s => s.action === 'RCV_ACK_FOR_FIN' && s.actor === 'server');
  assert(serverClosed, 'TCP: server receives final ACK and closes');
  
  // Final states
  assertEqual(r.clientFinal.state, 'CLOSED', 'Client final state = CLOSED');
  assertEqual(r.serverFinal.state, 'CLOSED', 'Server final state = CLOSED');
  assertEqual(r.timeWaitDuration, 2, 'TIME_WAIT duration = 2 MSL');
}

console.log('--- runTcpConnection: with data transfer ---');
{
  const r = SimCore.runTcpConnection({ clientIsn: 1000, serverIsn: 5000, dataBytes: 100 });
  // Should have data transfer steps between handshake and close
  const dataSteps = r.steps.filter(s => s.segment && s.segment.flags.PSH);
  assert(dataSteps.length >= 1, 'TCP with data: has PSH data segment');
  assertEqual(dataSteps[0].segment.dataLen, 100, 'TCP with data: data length = 100');
  const ackSteps = r.steps.filter(s => s.action === 'SEND_DATA_ACK');
  assert(ackSteps.length >= 1, 'TCP with data: has data ACK');
}

console.log('--- runTcpConnection: simultaneous close ---');
{
  const r = SimCore.runTcpConnection({ clientIsn: 1000, serverIsn: 5000, dataBytes: 0, simultaneousClose: true });
  // Both sides send FIN before receiving other's FIN
  const finSteps = r.steps.filter(s => s.action === 'SEND_FIN' || s.action === 'SEND_FIN_SIMUL');
  assert(finSteps.length >= 2, 'Simultaneous close: both sides send FIN');
  // Both enter CLOSING then TIME_WAIT
  const closingSteps = r.steps.filter(s => s.clientState?.state === 'CLOSING' || s.serverState?.state === 'CLOSING');
  assert(closingSteps.length > 0, 'Simultaneous close: CLOSING state reached');
  assertEqual(r.clientFinal.state, 'CLOSED', 'Simultaneous: client ends CLOSED');
  assertEqual(r.serverFinal.state, 'CLOSED', 'Simultaneous: server ends CLOSED');
}

console.log('--- simulateShortConnections: no port exhaustion ---');
{
  const r = SimCore.simulateShortConnections({ numConnections: 5, intervalMs: 1000, mslSeconds: 1 }); // 2s TIME_WAIT, 5 connections at 1s interval
  assertEqual(r.connections.length, 5, 'Short conns: 5 connections');
  assert(r.connections.every(c => c.success), 'Short conns: all succeed (no overlap)');
  assertEqual(r.portExhausted, false, 'Short conns: no port exhaustion');
}

console.log('--- simulateShortConnections: port exhaustion with fast connections ---');
{
  // 20 connections at 10ms interval with 30s MSL = 60s TIME_WAIT
  // All 20 will be in TIME_WAIT simultaneously
  const r = SimCore.simulateShortConnections({ numConnections: 20, intervalMs: 10, mslSeconds: 30 });
  assertEqual(r.connections.length, 20, 'Short conns: 20 connections');
  const failed = r.connections.filter(c => !c.success).length;
  // With 28232 ephemeral ports, 20 connections should not exhaust
  // But if we use many more...
  assert(r.maxTimeWait >= 20, 'Short conns: TIME_WAIT accumulates to at least 20');
  assertEqual(r.portExhausted, false, 'Short conns: 20 connections do not exhaust 28232 ports');
}

console.log('--- simulateShortConnections: port exhaustion scenario ---');
{
  // Use a tiny port range for testing exhaustion (not realistic but tests logic)
  // We can't easily test full exhaustion with default range, but we can verify TIME_WAIT counting
  const r = SimCore.simulateShortConnections({ numConnections: 50, intervalMs: 1, mslSeconds: 60 });
  assertEqual(r.connections.length, 50, 'Short conns: 50 connections');
  assert(r.maxTimeWait === 50, 'Short conns: max TIME_WAIT = 50 (all simultaneous)');
  // All connections should succeed with default ephemeral range
  const successful = r.connections.filter(c => c.success).length;
  assertEqual(successful, 50, 'Short conns: all 50 succeed with default range');
}

console.log('--- simulatePooledConnections: keep-alive reuses connections ---');
{
  const r = SimCore.simulatePooledConnections({ numRequests: 10, numConnections: 2 });
  assertEqual(r.connections.length, 10, 'Pooled: 10 requests');
  assertEqual(r.totalConnections, 2, 'Pooled: 2 unique connections');
  const reused = r.connections.filter(c => c.reused).length;
  assertEqual(reused, 8, 'Pooled: 8 requests reuse connections');
  assertEqual(r.maxTimeWait, 0, 'Pooled: max TIME_WAIT = 0');
  assertEqual(r.portExhausted, false, 'Pooled: no port exhaustion');
}

console.log('--- simulatePooledConnections: single connection pool ---');
{
  const r = SimCore.simulatePooledConnections({ numRequests: 5, numConnections: 1 });
  assertEqual(r.totalConnections, 1, 'Pooled: 1 unique connection');
  const reused = r.connections.filter(c => c.reused).length;
  assertEqual(reused, 4, 'Pooled: 4 requests reuse the single connection');
}

console.log('\n=== Edge Cases ===\n');

console.log('--- Empty process list ---');
{
  try {
    SimCore.runFCFS([]);
    assert(false, 'Empty: should throw');
  } catch (e) {
    assert(true, 'Empty: throws for empty array');
  }
}

console.log('--- Single process ---');
{
  const single = [{ name: 'P1', arrival: 0, burst: 5, priority: 1 }];
  const r = SimCore.runFCFS(single);
  assertEqual(r.timeline.length, 1, 'Single: 1 timeline entry');
  assertEqual(r.metrics.P1.waiting, 0, 'Single: wait=0');
  assertEqual(r.metrics.P1.turnaround, 5, 'Single: turnaround=5');
  assertEqual(r.metrics.P1.response, 0, 'Single: response=0');
  assertEqual(r.contextSwitches, 0, 'Single: 0 context switches');
}

console.log('--- Processes with same arrival ---');
{
  const sameArrival = [
    { name: 'P1', arrival: 0, burst: 5, priority: 2 },
    { name: 'P2', arrival: 0, burst: 3, priority: 1 },
  ];
  const r = SimCore.runFCFS(sameArrival);
  // FCFS should respect name order for same arrival
  assertEqual(r.timeline[0].pid, 'P1', 'Same arrival FCFS: P1 first (name order)');
  assertEqual(r.timeline[1].pid, 'P2', 'Same arrival FCFS: P2 second');
}

console.log('--- RR with quantum larger than bursts ---');
{
  const r = SimCore.runRR(sampleProcesses, 100);
  // Should behave like FCFS
  const fcfs = SimCore.runFCFS(sampleProcesses);
  assertEqual(r.timeline.length, fcfs.timeline.length, 'RR large quantum: same entries as FCFS');
  for (let i = 0; i < r.timeline.length; i++) {
    assertEqual(r.timeline[i].pid, fcfs.timeline[i].pid, 'RR large quantum: same order as FCFS');
  }
}

console.log('--- Priority with same priority ---');
{
  const samePri = [
    { name: 'P1', arrival: 0, burst: 5, priority: 1 },
    { name: 'P2', arrival: 0, burst: 3, priority: 1 },
  ];
  const r = SimCore.runPriority(samePri);
  // Should respect arrival then name order
  assertEqual(r.timeline[0].pid, 'P1', 'Same priority: P1 first (arrival then name)');
}

console.log('--- GC: basic minor GC (copying, ages, garbage) ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 3});

  let r = SimCore.gcAllocate(s, {size: 10, kind: 'long'});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 20, kind: 'long'});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 20, kind: 'short'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 50, 'GC basic: Eden holds 50MB before minor GC');

  r = SimCore.gcMinor(s);
  s = r.state;
  const snap = SimCore.gcSnapshot(s);
  assertEqual(snap.edenUsed, 0, 'GC basic: Eden empty after minor GC');
  assertEqual(snap.survivorUsed, 30, 'GC basic: 30MB live copied to survivor');
  assertEqual(snap.oldUsed, 0, 'GC basic: nothing promoted below threshold');
  assertEqual(s.minorGcCalls, 1, 'GC basic: one minor GC');
  assertEqual(r.event.copied.length, 2, 'GC basic: two live objects copied');
  assertEqual(r.event.promoted.length, 0, 'GC basic: no promotions');
  assertEqual(r.event.freed, 1, 'GC basic: one short-lived object freed');
  assertClose(r.event.pauseMs, 9, 0.001, 'GC basic: minor pause = 2 + 2*0.5 + 30*0.2 = 9ms');
  assert(s.eden.every(o => o.age === 1), 'GC basic: copied objects age 1');
}

console.log('--- GC: tenuring threshold promotes to Old ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 3});

  let r = SimCore.gcAllocate(s, {size: 10, kind: 'long'});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 20, kind: 'long'});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 20, kind: 'short'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 50, 'GC threshold: Eden holds 50MB before first GC');

  r = SimCore.gcMinor(s);
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 20, kind: 'long'});
  s = r.state;
  r = SimCore.gcMinor(s);
  s = r.state;
  r = SimCore.gcMinor(s);
  s = r.state;
  const snap = SimCore.gcSnapshot(s);
  assertEqual(snap.oldUsed, 30, 'GC threshold: 30MB promoted to Old at age 3');
  assertEqual(snap.survivorUsed, 20, 'GC threshold: 20MB stays in survivor at age 2');
  assertEqual(snap.edenUsed, 0, 'GC threshold: Eden empty after GC');
  assertEqual(r.event.promoted.length, 2, 'GC threshold: two objects promoted');
  assertEqual(r.event.copied.length, 1, 'GC threshold: one object copied to survivor');
  assertClose(r.event.pauseMs, 13.5, 0.001, 'GC threshold: pause = 2 + 3*0.5 + 50*0.2 = 13.5ms');
}

console.log('--- GC: age progression to default threshold 15 ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 15});
  let r = SimCore.gcAllocate(s, {size: 10, kind: 'long'});
  s = r.state;

  for (let i = 0; i < 14; i++) {
    r = SimCore.gcMinor(s);
    s = r.state;
  }
  let snap = SimCore.gcSnapshot(s);
  assertEqual(snap.oldUsed, 0, 'GC age: still in survivor after 14 minor GCs');
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 0, 'GC age: Eden empty after repeated GCs');

  r = SimCore.gcMinor(s);
  s = r.state;
  snap = SimCore.gcSnapshot(s);
  assertEqual(snap.oldUsed, 10, 'GC age: promoted to Old at 15th minor GC');
  assertEqual(snap.survivorUsed, 0, 'GC age: survivor empty after promotion');
  assertEqual(s.minorGcCalls, 15, 'GC age: 15 minor GCs recorded');
  assertEqual(s.old[0].age, 15, 'GC age: object age is 15 in Old');
}

console.log('--- GC: allocation triggers minor GC when Eden is full ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 15});
  for (let i = 0; i < 100; i++) {
    const r = SimCore.gcAllocate(s, {size: 1, kind: 'short'});
    s = r.state;
  }
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 100, 'GC auto: Eden full with 100 short objects');

  const r = SimCore.gcAllocate(s, {size: 1, kind: 'long'});
  s = r.state;
  const snap = SimCore.gcSnapshot(s);
  assertEqual(snap.edenUsed, 1, 'GC auto: new long object in Eden after minor GC');
  assertEqual(snap.survivorUsed, 0, 'GC auto: no live objects to copy');
  assertEqual(snap.oldUsed, 0, 'GC auto: nothing promoted');
  assertEqual(s.minorGcCalls, 1, 'GC auto: automatic minor GC ran');
  assertEqual(s.allocations, 101, 'GC auto: 101 allocations total');
  assertEqual(r.event.type, 'allocate', 'GC auto: event is the allocation, not the GC');
}

console.log('--- GC: full GC compacts live objects and frees Eden garbage ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 3});
  let r = SimCore.gcAllocate(s, {size: 30, kind: 'long'});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 40, kind: 'short'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 70, 'GC full: Eden holds 70MB before full GC');

  r = SimCore.gcFull(s);
  s = r.state;
  const snap = SimCore.gcSnapshot(s);
  assertEqual(snap.oldUsed, 30, 'GC full: 30MB live compacted to Old');
  assertEqual(snap.edenUsed, 0, 'GC full: Eden emptied');
  assertEqual(snap.survivorUsed, 0, 'GC full: survivors emptied');
  assertEqual(s.fullGcCalls, 1, 'GC full: one full GC');
  assertEqual(r.event.freed, 1, 'GC full: one garbage object freed');
  assertClose(r.event.pauseMs, 51, 0.001, 'GC full: pause = 20 + 1*1 + 30*1 = 51ms');
  assertEqual(s.old[0].id, 1, 'GC full: live object id preserved');
}

console.log('--- GC: large objects go directly to Old ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 300, tenuringThreshold: 15});
  let r = SimCore.gcAllocate(s, {size: 150, kind: 'large'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).oldUsed, 150, 'GC large: large object in Old');
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 0, 'GC large: Eden untouched');

  r = SimCore.gcAllocate(s, {size: 40, kind: 'short'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 40, 'GC large: short object in Eden');

  r = SimCore.gcAllocate(s, {size: 100, kind: 'large'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).oldUsed, 250, 'GC large: second large object appended to Old');
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 40, 'GC large: Eden still holds the short object');
}

console.log('--- GC: leak promotes until Old fills, then full GC cannot free -> OOM ---');
{
  let s = SimCore.createGcState({edenSize: 50, survivorSize: 25, oldSize: 100, tenuringThreshold: 2});
  let oom = false;
  let oomEvent = null;
  for (let i = 0; i < 200; i++) {
    const r = SimCore.gcAllocate(s, {size: 1, kind: 'long'});
    s = r.state;
    if (s.oom) { oom = true; oomEvent = r.event; break; }
  }
  assert(oom, 'GC leak: eventually hits OutOfMemoryError');
  const leakSnap = SimCore.gcSnapshot(s);
  assertEqual(leakSnap.oldUsed, 75, 'GC leak: Old near full (75/100) at OOM');
  assertEqual(leakSnap.edenUsed, 50, 'GC leak: Eden still full at OOM');
  assertEqual(leakSnap.survivorUsed, 25, 'GC leak: Survivor full at OOM');
  assertEqual(leakSnap.totalUsed, 150, 'GC leak: 150MB live cannot fit into 100MB Old');
  assertEqual(oomEvent.liveMb, 150, 'GC leak: full GC reports 150MB live');
  assert(oomEvent && oomEvent.type === 'full-gc' && oomEvent.oom, 'GC leak: OOM comes from full GC');
  assert(s.events.some(e => e.type === 'minor-gc'), 'GC leak: minor GCs ran before OOM');
}

console.log('--- GC: full GC cannot compact more live data than Old ---');
{
  let s = SimCore.createGcState({edenSize: 300, survivorSize: 100, oldSize: 50, tenuringThreshold: 15});
  const r = SimCore.gcAllocate(s, {size: 100, kind: 'long'});
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 100, 'GC full-OOM: 100MB in Eden');

  const fr = SimCore.gcFull(s);
  s = fr.state;
  assert(s.oom, 'GC full-OOM: full GC reports OOM when live > Old');
  assertEqual(fr.event.oom, true, 'GC full-OOM: event is marked oom');
  assertEqual(SimCore.gcSnapshot(s).oldUsed, 0, 'GC full-OOM: Old not corrupted');
  assertEqual(SimCore.gcSnapshot(s).edenUsed, 100, 'GC full-OOM: heap left intact for reset/retry');
}

console.log('--- GC: object too large for Old is an immediate OOM ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 50, tenuringThreshold: 15});
  const r = SimCore.gcAllocate(s, {size: 200, kind: 'large'});
  assert(r.state.oom, 'GC huge: OOM for large object larger than Old');
  assertEqual(r.event.type, 'oom', 'GC huge: oom event');
  assertEqual(SimCore.gcSnapshot(r.state).edenUsed, 0, 'GC huge: no partial allocation');
}

console.log('--- GC: references keep objects alive; unreachable object is garbage ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 3});
  let r = SimCore.gcAllocate(s, {size: 10, kind: 'long', root: true});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 10, kind: 'long', root: false, refs: [1]});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 10, kind: 'long', root: true, refs: [2]});
  s = r.state;

  r = SimCore.gcMinor(s);
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).survivorUsed, 30, 'GC refs: chain root -> 2 -> 1 survives');
  assertEqual(r.event.freed, 0, 'GC refs: no garbage in the reachable chain');
  assertEqual(r.event.copied.length, 3, 'GC refs: all three objects copied');

  r = SimCore.gcMinor(s);
  s = r.state;
  r = SimCore.gcMinor(s);
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).oldUsed, 30, 'GC refs: all promoted after threshold reached');
  assertEqual(SimCore.gcSnapshot(s).survivorUsed, 0, 'GC refs: survivor empty after promotion');
}

console.log('--- GC: threshold 1 promotes on the first minor GC ---');
{
  let s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 1});
  let r = SimCore.gcAllocate(s, {size: 10, kind: 'long'});
  s = r.state;
  r = SimCore.gcAllocate(s, {size: 10, kind: 'long'});
  s = r.state;
  r = SimCore.gcMinor(s);
  s = r.state;
  assertEqual(SimCore.gcSnapshot(s).oldUsed, 20, 'GC threshold 1: 20MB promoted immediately');
  assertEqual(SimCore.gcSnapshot(s).survivorUsed, 0, 'GC threshold 1: survivor empty');
  assertEqual(r.event.promoted.length, 2, 'GC threshold 1: two objects promoted');
}

console.log('--- GC: gcRun processes a batch and stops on OOM ---');
{
  const s0 = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 15});
  const run = SimCore.gcRun(s0, [
    {size: 10, kind: 'long'},
    {size: 10, kind: 'short'},
    {size: 10, kind: 'long'},
  ]);
  assertEqual(run.state.allocations, 3, 'GC run: three allocations');
  assertEqual(run.events.length, 3, 'GC run: three events');
  assertEqual(SimCore.gcSnapshot(run.state).edenUsed, 30, 'GC run: Eden holds 30MB');

  const leaky = SimCore.gcRun(
    SimCore.createGcState({edenSize: 50, survivorSize: 25, oldSize: 100, tenuringThreshold: 2}),
    Array.from({length: 300}, () => ({size: 1, kind: 'long'}))
  );
  assert(leaky.state.oom, 'GC run: batch stops at OOM');
  assert(leaky.events.length < 300, 'GC run: events stop at OOM');
  assert(leaky.events.some(e => e.type === 'full-gc' && e.oom), 'GC run: OOM event present');
}

console.log('--- GC: snapshot totals and invalid size ---');
{
  const s = SimCore.createGcState({edenSize: 100, survivorSize: 50, oldSize: 200, tenuringThreshold: 3});
  const snap0 = SimCore.gcSnapshot(s);
  assertEqual(snap0.totalUsed, 0, 'GC snapshot: empty heap total is 0');
  assertEqual(snap0.totalUsed, snap0.edenUsed + snap0.survivorUsed + snap0.oldUsed, 'GC snapshot: total is the sum of regions');

  const r = SimCore.gcAllocate(s, {size: 7, kind: 'long'});
  const snap1 = SimCore.gcSnapshot(r.state);
  assertEqual(snap1.totalUsed, 7, 'GC snapshot: total tracks allocation');

  let threw = false;
  try { SimCore.gcAllocate(s, {size: 0, kind: 'long'}); } catch (e) { threw = true; }
  assert(threw, 'GC snapshot: size 0 throws');

  threw = false;
  try { SimCore.gcAllocate(s, {size: 5, kind: 'bogus'}); } catch (e) { threw = true; }
  assert(threw, 'GC snapshot: unknown kind throws');
}

console.log('\n=== Summary ===');
console.log('Passed: ' + passed);
console.log('Failed: ' + failed);

if (failed > 0) {
  console.error('\n❌ Some tests failed!');
  process.exit(1);
} else {
  console.log('\n✅ All tests passed!');
  process.exit(0);
}