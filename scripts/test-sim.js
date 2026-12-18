/*
 * Test suite for SimCore (CPU scheduling + Race condition).
 * Run with: node scripts/test-sim.js
 * Exits with code 1 on failure.
 */
const SimCore = require('../js/core/simcore.js');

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