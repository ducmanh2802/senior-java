/* View "sim" — owner: task T4027. Contract: see AGENTS.md "Views". */
(function () {
  'use strict';

  App.i18n.add({
    vi: {
      'sim.title': 'Mô phỏng OS',
      'sim.subtitle': 'Mô phỏng trực quan: CPU scheduling (biểu đồ Gantt) + Race condition (thread interleaving) + Thay trang (FIFO/LRU/Clock/OPT) + GC & Heap thế hệ.',
      'sim.card.cpu': 'CPU Scheduling',
      'sim.card.cpuDesc': 'FCFS, SJF, SRTF, Round Robin, Priority. Vẽ biểu đồ Gantt, tính waiting/turnaround/response, đếm context switch.',
      'sim.card.race': 'Race Condition',
      'sim.card.raceDesc': '2 thread tăng counter++ (LOAD/ADD/STORE). Chế độ: không khoá, synchronized, AtomicInteger (CAS).',
      'sim.card.paging': 'Thay trang (Paging)',
      'sim.card.pagingDesc': 'FIFO, LRU, Clock (Second Chance), OPT. Lưới frame, hit/miss, đếm page fault, demo Belady anomaly.',
      'sim.listTitle': 'Chọn một mô phỏng',
      'sim.back': '← Danh sách',
      'sim.controls.play': '▶ Chạy',
      'sim.controls.pause': '⏸ Tạm dừng',
      'sim.controls.step': 'Bước →',
      'sim.controls.reset': '↺ Đặt lại',
      'sim.controls.speed': 'Tốc độ',
      'sim.controls.speedAria': 'Tốc độ chạy (1–10)',
      'sim.controls.shortcuts': 'Phím tắt: <kbd>Space</kbd> Chạy/Tạm dừng · <kbd>→</kbd> Bước · <kbd>R</kbd> Reset',
      'sim.cpu.title': 'CPU Scheduling',
      'sim.cpu.processTable': 'Bảng tiến trình',
      'sim.cpu.processName': 'Tên',
      'sim.cpu.processArrival': 'Arrival',
      'sim.cpu.processBurst': 'Burst',
      'sim.cpu.processPriority': 'Priority',
      'sim.cpu.addProcess': 'Thêm tiến trình',
      'sim.cpu.removeProcess': 'Xoá',
      'sim.cpu.algorithm': 'Thuật toán',
      'sim.cpu.algo.fcfs': 'FCFS',
      'sim.cpu.algo.sjf': 'SJF (non-preemptive)',
      'sim.cpu.algo.srtf': 'SRTF (preemptive)',
      'sim.cpu.algo.rr': 'Round Robin',
      'sim.cpu.algo.priority': 'Priority (non-preemptive)',
      'sim.cpu.quantum': 'Quantum',
      'sim.cpu.quantumAria': 'Quantum cho Round Robin (1–10)',
      'sim.cpu.loadSample': 'Tải mẫu',
      'sim.cpu.ganttTitle': 'Biểu đồ Gantt',
      'sim.cpu.metricsTitle': 'Chỉ số',
      'sim.cpu.waiting': 'Waiting',
      'sim.cpu.turnaround': 'Turnaround',
      'sim.cpu.response': 'Response',
      'sim.cpu.avg': 'TB',
      'sim.cpu.contextSwitches': 'Context switches',
      'sim.cpu.legend': 'Chú thích',
      'sim.race.title': 'Race Condition: counter++',
      'sim.race.increments': 'Số lần tăng mỗi thread',
      'sim.race.incrementsAria': 'Số lần tăng mỗi thread (1–20)',
      'sim.race.mode': 'Chế độ',
      'sim.race.mode.none': 'Không khoá (lost update)',
      'sim.race.mode.synchronized': 'synchronized (mutex)',
      'sim.race.mode.atomic': 'AtomicInteger (CAS)',
      'sim.race.seed': 'Seed',
      'sim.race.seedAria': 'Seed ngẫu nhiên cho interleaving',
      'sim.race.stepTitle': 'Các bước thực thi',
      'sim.race.thread': 'Thread',
      'sim.race.action': 'Hành động',
      'sim.race.value': 'Giá trị counter',
      'sim.race.expected': 'Mong đợi',
      'sim.race.note': 'Ghi chú',
      'sim.race.finalValue': 'Giá trị cuối',
      'sim.race.expectedValue': 'Mong đợi',
      'sim.race.lostUpdate': '⚠ Lost update!',
      'sim.race.noLostUpdate': '✓ Đúng (không lost update)',
      'sim.paging.title': 'Thay trang (Page Replacement)',
      'sim.paging.refs': 'Chuỗi tham chiếu trang',
      'sim.paging.refsAria': 'Chuỗi tham chiếu trang (cách nhau bởi dấu phẩy, ví dụ: 1,2,3,4,1,2,5)',
      'sim.paging.frames': 'Số frame',
      'sim.paging.framesAria': 'Số frame (1–10)',
      'sim.paging.sample': 'Mẫu',
      'sim.paging.sampleAria': 'Tải chuỗi tham chiếu mẫu',
      'sim.paging.algorithms': 'Thuật toán',
      'sim.paging.algo.fifo': 'FIFO',
      'sim.paging.algo.lru': 'LRU',
      'sim.paging.algo.clock': 'Clock (Second Chance)',
      'sim.paging.algo.opt': 'OPT (Tối ưu)',
      'sim.paging.gridTitle': 'Lưới Frame',
      'sim.paging.step': 'Bước',
      'sim.paging.page': 'Trang',
      'sim.paging.framesLabel': 'Frames',
      'sim.paging.hit': 'Hit',
      'sim.paging.miss': 'Miss',
      'sim.paging.faults': 'Page Fault',
      'sim.paging.hits': 'Hit',
      'sim.paging.rate': 'Tỷ lệ Fault',
      'sim.paging.beladyTitle': "Belady's Anomaly Demo",
      'sim.paging.beladyDesc': 'FIFO với 3 frame = 9 fault, 4 frame = 10 fault. Nhiều frame hơn → fault nhiều hơn!',
      'sim.paging.beladyRun': 'Chạy demo Belady',
      'sim.paging.legend': 'Chú thích',
      'sim.paging.legendHit': 'Hit (trang có trong frame)',
      'sim.paging.legendMiss': 'Miss (page fault)',
      'sim.paging.legendVictim': 'Frame bị thay thế',
      'sim.paging.legendEmpty': 'Frame trống',
    'sim.relatedTitle': 'Liên hệ phỏng vấn',
    'sim.relatedEmpty': 'Chưa có câu hỏi liên quan.',
    // Deadlock
    'sim.card.deadlock': 'Deadlock (khóa chết)',
    'sim.card.deadlockDesc': 'Đồ thị cấp phát tài nguyên: luồng tròn, khóa vuông. Phát hiện vòng chờ, tô đỏ chu trình, hiển thị jstack giả lập, áp dụng cách sửa (khoá thứ tự / tryLock timeout).',
    'sim.deadlock.title': 'Deadlock: đồ thị cấp phát tài nguyên',
    'sim.deadlock.scenario': 'Kịch bản',
    'sim.deadlock.scenario.transfer': 'Chuyển tiền hai chiều (lock ngược thứ tự)',
    'sim.deadlock.scenario.dining': '5 triết gia ăn tối',
    'sim.deadlock.fix': 'Cách sửa',
    'sim.deadlock.fix.none': 'Chưa áp dụng',
    'sim.deadlock.fix.lockordering': 'Sắp thứ tự khoá (theo id tài khoản)',
    'sim.deadlock.fix.trylock': 'tryLock có timeout',
    'sim.deadlock.apply': 'Áp dụng và chạy lại',
    'sim.deadlock.status.deadlock': '⚠ PHÁT HIỆN DEADLOCK — có vòng chờ',
    'sim.deadlock.status.ok': '✓ Không còn deadlock sau khi áp dụng cách sửa',
    'sim.deadlock.status.analyzing': 'Đang phát hiện chu trình…',
    'sim.deadlock.jstack': 'Thread dump giả lập (jstack)',
    'sim.deadlock.node.thread': 'Luồng (tròn)',
    'sim.deadlock.node.lock': 'Khóa (vuông)',
    'sim.deadlock.edge.wait': 'Chờ (request)',
    'sim.deadlock.edge.hold': 'Giữ (assign)',
    'sim.deadlock.edge.cycle': 'Chu trình deadlock',
    'sim.deadlock.coffman': '4 điều kiện Coffman: mutual exclusion, hold-and-wait, no-preemption, circular wait. Phá một điều kiện là hết deadlock.',
      'sim.deadlock.interview': 'Phỏng vấn hay hỏi: đọc jstack/tìm deadlock, tại sao chuyển tiền A→B và B→A cùng lúc dễ deadlock, khoá theo thứ tự id, tryLockTimeout, livelock vs starvation.',
    // TCP
    'sim.card.tcp': 'TCP Handshake & TIME_WAIT',
    'sim.card.tcpDesc': '3-way handshake (SYN/SYN-ACK/ACK) có seq/ack, truyền dữ liệu, đóng 4 bước (FIN/ACK), máy trạng thái 2 bên. Demo cạn port ephemeral khi mở nhiều kết nối ngắn (không pool) vs keep-alive/pool. Liên hệ CLOSE_WAIT, HikariCP, tcp_tw_reuse.',
    'sim.tcp.title': 'TCP: bắt tay & đóng kết nối',
    'sim.tcp.mode': 'Chế độ',
    'sim.tcp.mode.single': 'Một kết nối đầy đủ',
    'sim.tcp.mode.short': 'Nhiều kết nối ngắn (không pool)',
    'sim.tcp.mode.pooled': 'Connection pool / Keep-alive',
    'sim.tcp.clientIsn': 'Client ISN',
    'sim.tcp.clientIsnAria': 'Client Initial Sequence Number',
    'sim.tcp.serverIsn': 'Server ISN',
    'sim.tcp.serverIsnAria': 'Server Initial Sequence Number',
    'sim.tcp.dataBytes': 'Dữ liệu (bytes)',
    'sim.tcp.dataBytesAria': 'Số byte dữ liệu gửi (0 = chỉ handshake+close)',
    'sim.tcp.connections': 'Số kết nối',
    'sim.tcp.connectionsAria': 'Số kết nối ngắn liên tiếp (1–100)',
    'sim.tcp.intervalMs': 'Khoảng cách (ms)',
    'sim.tcp.intervalMsAria': 'Thời gian giữa các kết nối (1–1000 ms)',
    'sim.tcp.msl': 'MSL (giây)',
    'sim.tcp.mslAria': 'Maximum Segment Lifetime (30–120 giây)',
    'sim.tcp.poolSize': 'Pool size',
    'sim.tcp.poolSizeAria': 'Số kết nối trong pool (1–10)',
    'sim.tcp.sequenceTitle': 'Sơ đồ Sequence (Sequence Diagram)',
    'sim.tcp.stateTitle': 'Máy trạng thái Client / Server',
    'sim.tcp.segment': 'Segment',
    'sim.tcp.flags': 'Flags',
    'sim.tcp.seq': 'Seq',
    'sim.tcp.ack': 'Ack',
    'sim.tcp.len': 'Len',
    'sim.tcp.client': 'Client',
    'sim.tcp.server': 'Server',
    'sim.tcp.state': 'Trạng thái',
    'sim.tcp.sndUna': 'SndUna',
    'sim.tcp.sndNxt': 'SndNxt',
    'sim.tcp.rcvNxt': 'RcvNxt',
    'sim.tcp.statsTitle': 'Thống kê kết nối ngắn',
    'sim.tcp.totalConnections': 'Tổng kết nối',
    'sim.tcp.successful': 'Thành công',
    'sim.tcp.failed': 'Thất bại (cạn port)',
    'sim.tcp.maxTimeWait': 'TIME_WAIT tối đa',
    'sim.tcp.portExhausted': 'Cạn port ephemeral',
    'sim.tcp.ephemeralRange': 'Dải port ephemeral: 32768–60999',
    'sim.tcp.timeWaitDuration': 'TIME_WAIT = 2×MSL',
    'sim.tcp.relatedInterview': 'Phỏng vấn: TIME_WAIT 2×MSL là gì? CLOSE_WAIT dồn = app quên close(). Ephemeral port exhaustion fix: connection pool (HikariCP, HTTP client), SO_REUSEADDR, tcp_tw_reuse (Linux), keep-alive. RFC 793, RFC 6056.',
  },
  en: {
      'sim.title': 'OS Simulation',
      'sim.subtitle': 'Interactive visualizations: CPU scheduling (Gantt chart) + Race condition (thread interleaving) + Page replacement (FIFO/LRU/Clock/OPT) + GC & generational heap.',
      'sim.card.cpu': 'CPU Scheduling',
      'sim.card.cpuDesc': 'FCFS, SJF, SRTF, Round Robin, Priority. Gantt chart, waiting/turnaround/response, context switches.',
      'sim.card.race': 'Race Condition',
      'sim.card.raceDesc': '2 threads increment counter++ (LOAD/ADD/STORE). Modes: no lock, synchronized, AtomicInteger (CAS).',
      'sim.card.paging': 'Page Replacement',
      'sim.card.pagingDesc': 'FIFO, LRU, Clock (Second Chance), OPT. Frame grid, hit/miss, fault count, Belady anomaly demo.',
      'sim.listTitle': 'Choose a simulation',
      'sim.back': '← List',
      'sim.controls.play': '▶ Play',
      'sim.controls.pause': '⏸ Pause',
      'sim.controls.step': 'Step →',
      'sim.controls.reset': '↺ Reset',
      'sim.controls.speed': 'Speed',
      'sim.controls.speedAria': 'Playback speed (1–10)',
      'sim.controls.shortcuts': 'Shortcuts: <kbd>Space</kbd> Play/Pause · <kbd>→</kbd> Step · <kbd>R</kbd> Reset',
      'sim.cpu.title': 'CPU Scheduling',
      'sim.cpu.processTable': 'Process Table',
      'sim.cpu.processName': 'Name',
      'sim.cpu.processArrival': 'Arrival',
      'sim.cpu.processBurst': 'Burst',
      'sim.cpu.processPriority': 'Priority',
      'sim.cpu.addProcess': 'Add Process',
      'sim.cpu.removeProcess': 'Remove',
      'sim.cpu.algorithm': 'Algorithm',
      'sim.cpu.algo.fcfs': 'FCFS',
      'sim.cpu.algo.sjf': 'SJF (non-preemptive)',
      'sim.cpu.algo.srtf': 'SRTF (preemptive)',
      'sim.cpu.algo.rr': 'Round Robin',
      'sim.cpu.algo.priority': 'Priority (non-preemptive)',
      'sim.cpu.quantum': 'Quantum',
      'sim.cpu.quantumAria': 'Quantum for Round Robin (1–10)',
      'sim.cpu.loadSample': 'Load Sample',
      'sim.cpu.ganttTitle': 'Gantt Chart',
      'sim.cpu.metricsTitle': 'Metrics',
      'sim.cpu.waiting': 'Waiting',
      'sim.cpu.turnaround': 'Turnaround',
      'sim.cpu.response': 'Response',
      'sim.cpu.avg': 'Avg',
      'sim.cpu.contextSwitches': 'Context switches',
      'sim.cpu.legend': 'Legend',
      'sim.race.title': 'Race Condition: counter++',
      'sim.race.increments': 'Increments per thread',
      'sim.race.incrementsAria': 'Increments per thread (1–20)',
      'sim.race.mode': 'Mode',
      'sim.race.mode.none': 'No lock (lost update)',
      'sim.race.mode.synchronized': 'synchronized (mutex)',
      'sim.race.mode.atomic': 'AtomicInteger (CAS)',
      'sim.race.seed': 'Seed',
      'sim.race.seedAria': 'Random seed for interleaving',
      'sim.race.stepTitle': 'Execution Steps',
      'sim.race.thread': 'Thread',
      'sim.race.action': 'Action',
      'sim.race.value': 'Counter Value',
      'sim.race.expected': 'Expected',
      'sim.race.note': 'Note',
      'sim.race.finalValue': 'Final Value',
      'sim.race.expectedValue': 'Expected',
      'sim.race.lostUpdate': '⚠ Lost update!',
      'sim.race.noLostUpdate': '✓ Correct (no lost update)',
      'sim.paging.title': 'Page Replacement',
      'sim.paging.refs': 'Reference String',
      'sim.paging.refsAria': 'Page reference string (comma-separated, e.g. 1,2,3,4,1,2,5)',
      'sim.paging.frames': 'Frames',
      'sim.paging.framesAria': 'Number of frames (1–10)',
      'sim.paging.sample': 'Sample',
      'sim.paging.sampleAria': 'Load a sample reference string',
      'sim.paging.algorithms': 'Algorithms',
      'sim.paging.algo.fifo': 'FIFO',
      'sim.paging.algo.lru': 'LRU',
      'sim.paging.algo.clock': 'Clock (2nd Chance)',
      'sim.paging.algo.opt': 'OPT (Optimal)',
      'sim.paging.gridTitle': 'Frame Grid',
      'sim.paging.step': 'Step',
      'sim.paging.page': 'Page',
      'sim.paging.framesLabel': 'Frames',
      'sim.paging.hit': 'Hit',
      'sim.paging.miss': 'Miss',
      'sim.paging.faults': 'Faults',
      'sim.paging.hits': 'Hits',
      'sim.paging.rate': 'Fault Rate',
      'sim.paging.beladyTitle': "Belady's Anomaly Demo",
      'sim.paging.beladyDesc': 'FIFO with 3 frames = 9 faults, 4 frames = 10 faults. More frames → more faults!',
      'sim.paging.beladyRun': 'Run Belady Demo',
      'sim.paging.legend': 'Legend',
      'sim.paging.legendHit': 'Hit (page in frame)',
      'sim.paging.legendMiss': 'Miss (page fault)',
      'sim.paging.legendVictim': 'Replaced frame',
      'sim.paging.legendEmpty': 'Empty frame',
    'sim.relatedTitle': 'Interview Relevance',
    'sim.relatedEmpty': 'No related questions yet.',
    // Deadlock
    'sim.card.deadlock': 'Deadlock',
    'sim.card.deadlockDesc': 'Resource allocation graph: threads as circles, locks as squares. Detect wait-for cycle, highlight it, show simulated jstack, apply fixes (lock ordering / tryLock timeout).',
    'sim.deadlock.title': 'Deadlock: Resource Allocation Graph',
    'sim.deadlock.scenario': 'Scenario',
    'sim.deadlock.scenario.transfer': 'Two-way transfer (reverse lock order)',
    'sim.deadlock.scenario.dining': 'Dining philosophers (5)',
    'sim.deadlock.fix': 'Fix',
    'sim.deadlock.fix.none': 'None applied',
    'sim.deadlock.fix.lockordering': 'Lock ordering (by id)',
    'sim.deadlock.fix.trylock': 'tryLock with timeout',
    'sim.deadlock.apply': 'Apply and re-run',
    'sim.deadlock.status.deadlock': '⚠ DEADLOCK DETECTED — wait-for cycle found',
    'sim.deadlock.status.ok': '✓ No deadlock after applying fix',
    'sim.deadlock.status.analyzing': 'Detecting cycle…',
    'sim.deadlock.jstack': 'Simulated thread dump (jstack)',
    'sim.deadlock.node.thread': 'Thread (circle)',
    'sim.deadlock.node.lock': 'Lock (square)',
    'sim.deadlock.edge.wait': 'Waits (request)',
    'sim.deadlock.edge.hold': 'Holds (assign)',
    'sim.deadlock.edge.cycle': 'Deadlock cycle',
    'sim.deadlock.coffman': 'Four Coffman conditions: mutual exclusion, hold-and-wait, no-preemption, circular wait. Breaking one breaks deadlock.',
    'sim.deadlock.interview': 'Interview topics: read jstack to find deadlock, why two-way transfer A→B and B→A deadlocks, lock ordering by id, tryLock timeout, livelock vs starvation.',
    // TCP
    'sim.card.tcp': 'TCP Handshake & TIME_WAIT',
    'sim.card.tcpDesc': '3-way handshake (SYN/SYN-ACK/ACK) with seq/ack, data transfer, 4-way close (FIN/ACK), dual state machines. Demo ephemeral port exhaustion with short connections (no pool) vs keep-alive/pool. Related: CLOSE_WAIT, HikariCP, tcp_tw_reuse.',
    'sim.tcp.title': 'TCP: Handshake & Connection Close',
    'sim.tcp.mode': 'Mode',
    'sim.tcp.mode.single': 'Single full connection',
    'sim.tcp.mode.short': 'Many short connections (no pool)',
    'sim.tcp.mode.pooled': 'Connection pool / Keep-alive',
    'sim.tcp.clientIsn': 'Client ISN',
    'sim.tcp.clientIsnAria': 'Client Initial Sequence Number',
    'sim.tcp.serverIsn': 'Server ISN',
    'sim.tcp.serverIsnAria': 'Server Initial Sequence Number',
    'sim.tcp.dataBytes': 'Data (bytes)',
    'sim.tcp.dataBytesAria': 'Bytes of data to send (0 = handshake+close only)',
    'sim.tcp.connections': 'Connections',
    'sim.tcp.connectionsAria': 'Number of short connections (1–100)',
    'sim.tcp.intervalMs': 'Interval (ms)',
    'sim.tcp.intervalMsAria': 'Time between connections (1–1000 ms)',
    'sim.tcp.msl': 'MSL (sec)',
    'sim.tcp.mslAria': 'Maximum Segment Lifetime (30–120 sec)',
    'sim.tcp.poolSize': 'Pool size',
    'sim.tcp.poolSizeAria': 'Number of pooled connections (1–10)',
    'sim.tcp.sequenceTitle': 'Sequence Diagram',
    'sim.tcp.stateTitle': 'Client / Server State Machines',
    'sim.tcp.segment': 'Segment',
    'sim.tcp.flags': 'Flags',
    'sim.tcp.seq': 'Seq',
    'sim.tcp.ack': 'Ack',
    'sim.tcp.len': 'Len',
    'sim.tcp.client': 'Client',
    'sim.tcp.server': 'Server',
    'sim.tcp.state': 'State',
    'sim.tcp.sndUna': 'SndUna',
    'sim.tcp.sndNxt': 'SndNxt',
    'sim.tcp.rcvNxt': 'RcvNxt',
    'sim.tcp.statsTitle': 'Short Connection Statistics',
    'sim.tcp.totalConnections': 'Total Connections',
    'sim.tcp.successful': 'Successful',
    'sim.tcp.failed': 'Failed (port exhausted)',
    'sim.tcp.maxTimeWait': 'Max TIME_WAIT',
    'sim.tcp.portExhausted': 'Ephemeral port exhausted',
    'sim.tcp.ephemeralRange': 'Ephemeral port range: 32768–60999',
    'sim.tcp.timeWaitDuration': 'TIME_WAIT = 2×MSL',
    'sim.tcp.relatedInterview': 'Interview: What is TIME_WAIT 2×MSL? CLOSE_WAIT buildup = app forgot close(). Ephemeral port exhaustion fix: connection pool (HikariCP, HTTP client), SO_REUSEADDR, tcp_tw_reuse (Linux), keep-alive. RFC 793, RFC 6056.',
  },
});

  App.i18n.add({
    vi: {
      'sim.card.gc': 'GC & Heap thế hệ',
      'sim.card.gcDesc': 'Mô hình Eden/S0/S1/Old, cấp phát object, minor/full GC, tenuring, OOM và memory leak. Đồ thị heap theo thời gian.',
      'sim.gc.title': 'GC & Heap thế hệ',
      'sim.gc.scenario': 'Kịch bản',
      'sim.gc.scenario.leak': 'Memory leak (cache static)',
      'sim.gc.scenario.churn': 'Churn ngắn/dài hạn',
      'sim.gc.scenario.large': 'Object lớn',
      'sim.gc.kind': 'Loại object',
      'sim.gc.kind.short': 'Ngắn hạn (chết)',
      'sim.gc.kind.long': 'Dài hạn (root)',
      'sim.gc.kind.large': 'Lớn (→ Old)',
      'sim.gc.size': 'Cấp phát (MB)',
      'sim.gc.sizeAria': 'Kích thước object bằng MB',
      'sim.gc.eden': 'Eden (MB)',
      'sim.gc.survivor': 'Survivor (MB)',
      'sim.gc.old': 'Old (MB)',
      'sim.gc.tenuring': 'Ngưỡng tenuring (tuổi)',
      'sim.gc.tenuringAria': 'Ngưỡng tenuring, mặc định 15',
      'sim.gc.allocate': 'Cấp phát object',
      'sim.gc.minor': 'Minor GC',
      'sim.gc.full': 'Full GC',
      'sim.gc.play': '▶ Chạy tự động',
      'sim.gc.pause': '⏸ Tạm dừng',
      'sim.gc.reset': '↺ Đặt lại',
      'sim.gc.speed': 'Tốc độ',
      'sim.gc.speedAria': 'Tốc độ chạy tự động (1–10)',
      'sim.gc.shortcuts': 'Phím tắt: <kbd>Space</kbd> Chạy/Tạm dừng · <kbd>→</kbd> Cấp phát · <kbd>R</kbd> Đặt lại',
      'sim.gc.heapTitle': 'Sơ đồ heap',
      'sim.gc.edenLabel': 'Eden',
      'sim.gc.survivorLabel': 'Survivor (S0/S1)',
      'sim.gc.oldLabel': 'Old (Tenured)',
      'sim.gc.usedOf': '{used} / {size} MB',
      'sim.gc.objects': '{n} object',
      'sim.gc.maxAge': 'Tuổi tối đa: {age}',
      'sim.gc.free': 'trống',
      'sim.gc.metricsTitle': 'Chỉ số',
      'sim.gc.total': 'Tổng',
      'sim.gc.pause': 'Tổng pause',
      'sim.gc.minorGcs': 'Minor GC',
      'sim.gc.fullGcs': 'Full GC',
      'sim.gc.objectsTotal': 'Object sống',
      'sim.gc.oomTitle': 'OutOfMemoryError',
      'sim.gc.oomMessage': 'Live set lớn hơn khả năng gom của Old. Full GC không giải phóng được cache đang được giữ.',
      'sim.gc.okTitle': 'Heap ổn',
      'sim.gc.chartTitle': 'Heap theo thời gian',
      'sim.gc.chartHint': 'Mỗi điểm là một bước (cấp phát/GC). Đường đứt dọc là lần GC.',
      'sim.gc.logTitle': 'Nhật ký bước',
      'sim.gc.step': 'Bước',
      'sim.gc.action': 'Hành động',
      'sim.gc.detail': 'Chi tiết',
      'sim.gc.pauseMs': 'Pause (ms)',
      'sim.gc.edenCol': 'Eden',
      'sim.gc.survivorCol': 'Survivor',
      'sim.gc.oldCol': 'Old',
      'sim.gc.emptyLog': 'Chưa có bước nào. Bấm “Cấp phát object” hoặc “Chạy tự động”.',
      'sim.gc.recentTitle': 'Object gần đây',
      'sim.gc.recentEmpty': 'Không có object sống.',
      'sim.gc.objId': 'ID',
      'sim.gc.objSize': 'Size',
      'sim.gc.objAge': 'Tuổi',
      'sim.gc.objRegion': 'Vùng',
      'sim.gc.objRoot': 'Root',
      'sim.gc.interviewTitle': 'Liên hệ phỏng vấn',
      'sim.gc.interview1': 'GC xác định object rác bằng reachability từ GC Roots (local variable, static, JNI…), không phải reference counting. Object không ai giữ thì chết, dù code chưa gỡ tham chiếu tường minh.',
      'sim.gc.interview2': 'Giả thuyết thế hệ: phần lớn object chết sớm. Eden bị fill → minor GC (copying, nhanh, chỉ young); object sống qua đủ nhiều minor GC được promote sang Old; Old đầy → full GC (mark-compact/quét toàn heap, pause lớn).',
      'sim.gc.interview3': 'Memory leak thường là object sống vĩnh viễn vì một root giữ chúng (cache static không giới hạn, List field, ThreadLocal, listener không gỡ). Heap dump/MAT: dominator tree, retained size, path to GC Roots; so sánh hai dump để thấy delta.',
      'sim.gc.interview4': 'Chọn collector: G1 mặc định (region, mixed GC, pause target); ZGC/Shenandoah cho pause rất thấp nhưng tốn CPU; đọc -Xlog:gc*/jstat/JFR, phân biệt pause problem vs throughput problem. Trong container dùng -XX:MaxRAMPercentage, không đặt Xmx = RAM limit.',
      'sim.gc.interview5': 'Khi OOM: đọc message (Java heap space / Metaspace / direct buffer), bật -XX:+HeapDumpOnOutOfMemoryError, tìm leak bằng MAT, sửa root cause (giới hạn cache, gỡ listener, close resource), rồi resize heap dựa trên allocation rate và target pause.',
      'sim.gc.simplified': 'Mô hình đơn giản hoá: Eden/S0/S1/Old, minor GC copying, full GC mark-compact. G1 thật chia region, dùng concurrent/mixed GC và thả nhanh trẻ; ZGC di chuyển object đồng thời. Số pause là giả lập để so sánh xu hướng, không phải đo thật.',
      'sim.gc.statusOom': '⚠ OOM',
      'sim.gc.statusOk': '✓ Heap ổn',
      'sim.gc.autoOom': 'Đã OOM — dừng tự động. Đặt lại để thử lại.',
      'sim.gc.deferred': 'Minor GC không đủ chỗ → Full GC',
    },
    en: {
      'sim.card.gc': 'GC & Generational Heap',
      'sim.card.gcDesc': 'Eden/S0/S1/Old model, object allocation, minor/full GC, tenuring, OOM and memory leak. Heap-over-time chart.',
      'sim.gc.title': 'GC & Generational Heap',
      'sim.gc.scenario': 'Scenario',
      'sim.gc.scenario.leak': 'Memory leak (static cache)',
      'sim.gc.scenario.churn': 'Short/long churn',
      'sim.gc.scenario.large': 'Large objects',
      'sim.gc.kind': 'Object kind',
      'sim.gc.kind.short': 'Short-lived (dies)',
      'sim.gc.kind.long': 'Long-lived (root)',
      'sim.gc.kind.large': 'Large (→ Old)',
      'sim.gc.size': 'Allocate (MB)',
      'sim.gc.sizeAria': 'Object size in MB',
      'sim.gc.eden': 'Eden (MB)',
      'sim.gc.survivor': 'Survivor (MB)',
      'sim.gc.old': 'Old (MB)',
      'sim.gc.tenuring': 'Tenuring threshold (age)',
      'sim.gc.tenuringAria': 'Tenuring threshold, default 15',
      'sim.gc.allocate': 'Allocate object',
      'sim.gc.minor': 'Minor GC',
      'sim.gc.full': 'Full GC',
      'sim.gc.play': '▶ Run auto',
      'sim.gc.pause': '⏸ Pause',
      'sim.gc.reset': '↺ Reset',
      'sim.gc.speed': 'Speed',
      'sim.gc.speedAria': 'Auto speed (1–10)',
      'sim.gc.shortcuts': 'Shortcuts: <kbd>Space</kbd> Play/Pause · <kbd>→</kbd> Allocate · <kbd>R</kbd> Reset',
      'sim.gc.heapTitle': 'Heap diagram',
      'sim.gc.edenLabel': 'Eden',
      'sim.gc.survivorLabel': 'Survivor (S0/S1)',
      'sim.gc.oldLabel': 'Old (Tenured)',
      'sim.gc.usedOf': '{used} / {size} MB',
      'sim.gc.objects': '{n} objects',
      'sim.gc.maxAge': 'Max age: {age}',
      'sim.gc.free': 'empty',
      'sim.gc.metricsTitle': 'Metrics',
      'sim.gc.total': 'Total',
      'sim.gc.pause': 'Total pause',
      'sim.gc.minorGcs': 'Minor GCs',
      'sim.gc.fullGcs': 'Full GCs',
      'sim.gc.objectsTotal': 'Live objects',
      'sim.gc.oomTitle': 'OutOfMemoryError',
      'sim.gc.oomMessage': 'The live set is larger than what Old can hold. Full GC cannot free the cache that is still rooted.',
      'sim.gc.okTitle': 'Heap healthy',
      'sim.gc.chartTitle': 'Heap over time',
      'sim.gc.chartHint': 'Each point is a step (allocation/GC). Vertical dashed lines are GC events.',
      'sim.gc.logTitle': 'Step log',
      'sim.gc.step': 'Step',
      'sim.gc.action': 'Action',
      'sim.gc.detail': 'Detail',
      'sim.gc.pauseMs': 'Pause (ms)',
      'sim.gc.edenCol': 'Eden',
      'sim.gc.survivorCol': 'Survivor',
      'sim.gc.oldCol': 'Old',
      'sim.gc.emptyLog': 'No steps yet. Press “Allocate object” or “Run auto”.',
      'sim.gc.recentTitle': 'Recent objects',
      'sim.gc.recentEmpty': 'No live objects.',
      'sim.gc.objId': 'ID',
      'sim.gc.objSize': 'Size',
      'sim.gc.objAge': 'Age',
      'sim.gc.objRegion': 'Region',
      'sim.gc.objRoot': 'Root',
      'sim.gc.interviewTitle': 'Interview relevance',
      'sim.gc.interview1': 'GC finds garbage by reachability from GC Roots (local variables, statics, JNI…), not reference counting. An object dies when nothing holds it, even if you never null the reference explicitly.',
      'sim.gc.interview2': 'Generational hypothesis: most objects die young. Eden fills → minor GC (copying, fast, young only); live objects survive enough minor GCs and get promoted to Old; Old fills → full GC (whole-heap mark/compact, long pause).',
      'sim.gc.interview3': 'Memory leaks are usually eternally live objects held by a root (unbounded static cache, List field, ThreadLocal, unregistered listener). Heap dump/MAT: dominator tree, retained size, path to GC Roots; diff two dumps to see the delta.',
      'sim.gc.interview4': 'Chooser: G1 default (regions, mixed GC, pause target); ZGC/Shenandoah very low pauses but more CPU; read -Xlog:gc*/jstat/JFR and separate pause problems from throughput problems. In containers use -XX:MaxRAMPercentage, not Xmx = RAM limit.',
      'sim.gc.interview5': 'On OOM: read the message (Java heap space / Metaspace / direct buffer), enable -XX:+HeapDumpOnOutOfMemoryError, find the leak with MAT, fix the root cause (bounded cache, unregister listeners, close resources), then resize the heap from allocation rate and pause target.',
      'sim.gc.simplified': 'Simplified model: Eden/S0/S1/Old, copying minor GC, mark-compact full GC. Real G1 uses regions, concurrent/mixed GC and fast young collection; ZGC moves objects concurrently. Pause numbers are simulated for trend comparison, not real measurements.',
      'sim.gc.statusOom': '⚠ OOM',
      'sim.gc.statusOk': '✓ Heap healthy',
      'sim.gc.autoOom': 'OOM — auto stopped. Reset to try again.',
      'sim.gc.deferred': 'Minor GC out of space → Full GC',
    },
  });

  // Registry of simulations
  const SIMS = [
    {
      id: 'cpu-sched',
      titleKey: 'sim.card.cpu',
      descKey: 'sim.card.cpuDesc',
      related: ['concurrency-001', 'concurrency-002', 'concurrency-003', 'osnet-001', 'osnet-002'],
      mount: mountCpuSched,
    },
    {
      id: 'race',
      titleKey: 'sim.card.race',
      descKey: 'sim.card.raceDesc',
      related: ['concurrency-001', 'concurrency-002', 'concurrency-003', 'concurrency-004', 'concurrency-005'],
      mount: mountRace,
    },
    {
      id: 'deadlock',
      titleKey: 'sim.card.deadlock',
      descKey: 'sim.card.deadlockDesc',
      related: ['concurrency-006'],
      mount: mountDeadlock,
    },
    {
      id: 'gc',
      titleKey: 'sim.card.gc',
      descKey: 'sim.card.gcDesc',
      related: ['jvm-001', 'jvm-002', 'jvm-004', 'jvm-005', 'jvm-021', 'jvm-039', 'jvm-046', 'jvm-072'],
      mount: mountGc,
    },
    {
      id: 'tcp',
      titleKey: 'sim.card.tcp',
      descKey: 'sim.card.tcpDesc',
      related: ['osnet-001', 'osnet-002', 'osnet-003', 'osnet-004', 'osnet-005'],
      mount: mountTcp,
    },
  ];

  let keyCleanup = null;
  let currentSim = null;
  let animationId = null;
  let animationTimer = null;

  function validateRelatedIds(ids) {
    const allQuestions = (window.QUESTIONS || []).concat(App.lite ? App.lite('questions') : []);
    const valid = [];
    const seen = new Set();
    for (const id of ids) {
      if (seen.has(id)) continue;
      const found = allQuestions.find(q => q.id === id);
      if (found) {
        valid.push(id);
        seen.add(id);
      }
    }
    return valid;
  }

function renderRelated(root, relatedIds) {
  const valid = validateRelatedIds(relatedIds);
  if (!valid.length) return '<p class="small muted">' + App.t('sim.relatedEmpty') + '</p>';
  const links = valid.map(id => {
    const q = (window.QUESTIONS || []).find(x => x.id === id);
    if (!q) return '';
    const questionText = q.q ? q.q.trim() : '';
    const truncatedText = questionText.length > 60 ? questionText.substring(0, 60) + '...' : questionText;
    const topic = q ? App.topic(q.topic) : null;
    const href = topic ? '#/bank/' + topic.id : '#/' + id; // fallback
    return '<a class="chip" href="' + App.esc(href) + '">' + App.esc(truncatedText) + '</a>';
  }).join('');
  return '<div class="sim-related"><h3>' + App.t('sim.relatedTitle') + '</h3><div class="chips">' + links + '</div></div>';
}

  // ============================================================
  // LIST VIEW
  // ============================================================
  function renderList(root) {
    root.innerHTML =
      '<div class="page-head">' +
        '<h1>' + App.t('sim.title') + '</h1>' +
        '<p>' + App.t('sim.subtitle') + '</p>' +
      '</div>' +
      '<div class="card sim-list" role="list">' +
        SIMS.map(sim =>
          '<a class="sim-card" href="#/sim/' + sim.id + '" role="listitem" tabindex="0">' +
            '<h3>' + App.t(sim.titleKey) + '</h3>' +
            '<p>' + App.t(sim.descKey) + '</p>' +
          '</a>'
        ).join('') +
      '</div>';
  }

  // ============================================================
  // CPU SCHEDULING MOUNT
  // ============================================================
  function mountCpuSched(root) {
    // State
    const state = {
      processes: SimCore.CPU_SAMPLE_PROCESSES.map((p, i) => ({ ...p, _id: i })),
      nextId: SimCore.CPU_SAMPLE_PROCESSES.length,
      algorithm: 'fcfs',
      quantum: 2,
      playing: false,
      speed: 3, // 1-10
      currentStep: 0,
      result: null,
      timeline: [],
    };

    function render() {
      const t = App.t.bind(App);
      const algoOptions = [
        { id: 'fcfs', label: t('sim.cpu.algo.fcfs') },
        { id: 'sjf', label: t('sim.cpu.algo.sjf') },
        { id: 'srtf', label: t('sim.cpu.algo.srtf') },
        { id: 'rr', label: t('sim.cpu.algo.rr') },
        { id: 'priority', label: t('sim.cpu.algo.priority') },
      ];

      // Recompute result if needed
      if (!state.result || state._dirty) {
        state.result = SimCore.runScheduling(state.algorithm, state.processes.map(p => ({ name: p.name, arrival: p.arrival, burst: p.burst, priority: p.priority })), { quantum: state.quantum });
        state.timeline = state.result.timeline;
        state.currentStep = 0;
        state._dirty = false;
      }

      const maxTime = state.timeline.length ? Math.max(...state.timeline.map(e => e.end)) : 0;
      const progress = state.playing ? (state.currentStep / state.timeline.length) : 0;

root.innerHTML =
  '<div class="page-head sim-head">' +
    '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
    '<h1>' + App.t('sim.cpu.title') + '</h1></div>' +
  '</div>' +
  '<div class="sim-layout">' +
    '<section class="card sim-controls">' +
      '<div class="sim-control-row">' +
        '<label><span>' + App.t('sim.cpu.algorithm') + '</span>' +
        '<select class="select sim-algo" id="simAlgo" aria-label="' + App.t('sim.cpu.algorithm') + '">' +
          algoOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.algorithm ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('') +
        '</select></label>' +
        '<label id="quantumLabel" class="sim-quantum-wrap" style="' + (state.algorithm === 'rr' ? '' : 'display:none') + '">' +
          '<span>' + App.t('sim.cpu.quantum') + '</span>' +
          '<input type="range" class="input sim-quantum" id="simQuantum" min="1" max="10" value="' + state.quantum + '" aria-label="' + App.t('sim.cpu.quantumAria') + '">' +
          '<span class="sim-quantum-value" id="quantumValue">' + state.quantum + '</span>' +
        '</label>' +
      '</div>' +
      '<div class="sim-control-row">' +
        '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' +
          (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
        '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= state.timeline.length ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
        '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
        '<label class="sim-speed-wrap">' +
          '<span>' + t('sim.controls.speed') + '</span>' +
          '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
          '<span class="sim-speed-value">' + state.speed + 'x</span>' +
        '</label>' +
      '</div>' +
      '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
    '</section>' +
    '<section class="card sim-process-table">' +
      '<h3>' + t('sim.cpu.processTable') + '</h3>' +
      '<div class="sim-table-wrap">' +
        '<table class="sim-table">' +
          '<thead><tr>' +
            '<th>' + t('sim.cpu.processName') + '</th>' +
            '<th>' + t('sim.cpu.processArrival') + '</th>' +
            '<th>' + t('sim.cpu.processBurst') + '</th>' +
            '<th>' + t('sim.cpu.processPriority') + '</th>' +
            '<th></th>' +
          '</tr></thead>' +
          '<tbody>' +
            state.processes.map((p, i) =>
              '<tr>' +
                '<td><input type="text" class="input sim-proc-name" data-idx="' + i + '" value="' + App.esc(p.name) + '" aria-label="' + t('sim.cpu.processName') + '"></td>' +
                '<td><input type="number" class="input sim-proc-arrival" data-idx="' + i + '" value="' + p.arrival + '" min="0" max="100" aria-label="' + t('sim.cpu.processArrival') + '"></td>' +
                '<td><input type="number" class="input sim-proc-burst" data-idx="' + i + '" value="' + p.burst + '" min="1" max="100" aria-label="' + t('sim.cpu.processBurst') + '"></td>' +
                '<td><input type="number" class="input sim-proc-priority" data-idx="' + i + '" value="' + p.priority + '" min="1" max="10" aria-label="' + t('sim.cpu.processPriority') + '"></td>' +
                '<td><button type="button" class="btn sm bad sim-proc-remove" data-idx="' + i + '" aria-label="' + t('sim.cpu.removeProcess') + '">' + t('sim.cpu.removeProcess') + '</button></td>' +
              '</tr>'
            ).join('') +
          '</tbody>' +
        '</table>' +
      '</div>' +
    '</section>' +
    '<section class="card sim-gantt">' +
      '<h3>' + t('sim.cpu.ganttTitle') + '</h3>' +
      '<div class="sim-gantt-wrap" role="img" aria-label="' + t('sim.cpu.ganttTitle') + '">' +
        renderGanttSVG(state) +
      '</div>' +
      '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
        '<i style="width:' + (progress * 100) + '%"></i>' +
      '</div>' +
      '<div class="sim-legend" id="simLegend">' + renderLegend(state) + '</div>' +
    '</section>' +
    '<section class="card sim-metrics">' +
      '<h3>' + t('sim.cpu.metricsTitle') + '</h3>' +
      renderMetricsTable(state) +
      '<p class="sim-ctx"><strong>' + t('sim.cpu.contextSwitches') + ':' + '</strong> ' + state.result.contextSwitches + '</p>' +
      '<p class="sim-interview">' +
        '<strong>Liên hệ phỏng vấn:</strong><br>' +
        '• FCFS/SJF: Thuật toán排序 đơn giản, thường được hỏi về quản lý tiến trình cơ bản.<br>' +
        '• SRTF/Round Robin: Yêu cầu hiểu biết về lập trình concurrent và quản lý thời gian, phỏng vấn bằng cách mô phỏng lịch trình hiệu quả.<br>' +
        '• Priority: Phản ánh khả năng ưu tiên và phân loại công việc quan trọng trong môi trường thực tế.<br>' +
        '• Waiting/Turnaround/Response: Các chỉ số phản ánh hiểu biết về quản lý tài nguyên và trải nghiệm người dùng.<br>' +
      '</p>' +
    '</section>' +
  '</div>' +
  renderRelated(root, SIMS[0].related);

    // Bind events
    bindCpuEvents(root, state);
  }

function renderGanttSVG(state) {
  if (!state.timeline.length) {
    return '<div class="sim-gantt-empty">' + App.t('sim.cpu.ganttTitle') + ': ' + App.t('sim.relatedEmpty') + '</div>';
  }

  const maxTime = Math.max(...state.timeline.map(e => e.end));
  const minWidth = 400;
  const width = Math.max(minWidth, maxTime * 60);
  const rowHeight = 36;
  const labelWidth = 80;
  const headerHeight = 30;
  const totalHeight = headerHeight + state.processes.length * rowHeight + 20;

    // Color map for processes
    const colors = ['#e8650c', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#84cc16'];
    const procColors = {};
    state.processes.forEach((p, i) => { procColors[p.name] = colors[i % colors.length]; });

    // Build SVG
    let svg = '<svg class="sim-gantt-svg" viewBox="0 0 ' + width + ' ' + totalHeight + '" preserveAspectRatio="none">';
    // Time axis
    svg += '<g class="sim-gantt-axis">';
    for (let t = 0; t <= maxTime; t++) {
      const x = labelWidth + t * 60;
      svg += '<line x1="' + x + '" y1="0" x2="' + x + '" y2="' + totalHeight + '" stroke="var(--border)" stroke-width="0.5"/>';
      svg += '<text x="' + x + '" y="' + (headerHeight - 4) + '" font-size="10" fill="var(--muted)" text-anchor="middle" font-family="var(--mono)">' + t + '</text>';
    }
    svg += '</g>';

    // Process rows
    state.processes.forEach((p, i) => {
      const y = headerHeight + i * rowHeight;
      const color = procColors[p.name];
      svg += '<rect x="0" y="' + y + '" width="' + labelWidth + '" height="' + rowHeight + '" fill="var(--surface-2)" rx="4"/>';
      svg += '<text x="' + (labelWidth - 8) + '" y="' + (y + rowHeight / 2 + 4) + '" font-size="12" fill="var(--text)" text-anchor="end" font-family="var(--mono)" font-weight="600">' + App.esc(p.name) + '</text>';

      // Timeline bars for this process
      state.timeline.filter(e => e.pid === p.name).forEach(entry => {
        const x = labelWidth + entry.start * 60;
        const w = (entry.end - entry.start) * 60;
        svg += '<rect class="sim-gantt-bar" x="' + x + '" y="' + (y + 4) + '" width="' + w + '" height="' + (rowHeight - 8) + '" fill="' + color + '" rx="3" opacity="0.9"/>';
        if (w > 30) {
          svg += '<text x="' + (x + w / 2) + '" y="' + (y + rowHeight / 2 + 4) + '" font-size="11" fill="white" text-anchor="middle" font-weight="600" font-family="var(--mono)">' + (entry.end - entry.start) + '</text>';
        }
      });

      // Highlight current step during playback
      if (state.playing && state.currentStep < state.timeline.length) {
        const current = state.timeline[state.currentStep];
        if (current.pid === p.name) {
          const x = labelWidth + current.start * 60;
          const w = (current.end - current.start) * 60;
          svg += '<rect x="' + x + '" y="' + (y + 4) + '" width="' + w + '" height="' + (rowHeight - 8) + '" fill="none" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4,4" rx="3"/>';
        }
      }
    });

    // Current time marker during playback
    if (state.playing && state.currentStep < state.timeline.length) {
      const current = state.timeline[state.currentStep];
      const x = labelWidth + current.end * 60;
      svg += '<line class="sim-gantt-cursor" x1="' + x + '" y1="0" x2="' + x + '" y2="' + totalHeight + '" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4,4"/>';
      svg += '<text x="' + x + '" y="16" font-size="11" fill="var(--accent)" text-anchor="middle" font-family="var(--mono)" font-weight="600">t=' + current.end + '</text>';
    }

    svg += '</svg>';
    return svg;
  }

  function renderLegend(state) {
    const colors = ['#e8650c', '#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#ec4899', '#06b6d4', '#84cc16'];
    return state.processes.map((p, i) =>
      '<span class="sim-legend-item"><span class="sim-legend-color" style="background:' + colors[i % colors.length] + '"></span>' + App.esc(p.name) + '</span>'
    ).join('');
  }

  function renderMetricsTable(state) {
    const t = App.t.bind(App);
    const metrics = state.result.metrics;
    const avg = state.result.avg;
    const rows = state.processes.map(p => {
      const m = metrics[p.name];
      return '<tr>' +
        '<td>' + App.esc(p.name) + '</td>' +
        '<td>' + (m ? m.waiting.toFixed(2) : '-') + '</td>' +
        '<td>' + (m ? m.turnaround.toFixed(2) : '-') + '</td>' +
        '<td>' + (m ? m.response.toFixed(2) : '-') + '</td>' +
      '</tr>';
    }).join('');
    return '<table class="sim-metrics-table">' +
      '<thead><tr><th>' + t('sim.cpu.processName') + '</th><th>' + t('sim.cpu.waiting') + '</th><th>' + t('sim.cpu.turnaround') + '</th><th>' + t('sim.cpu.response') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td><strong>' + t('sim.cpu.avg') + '</strong></td><td><strong>' + avg.waiting.toFixed(2) + '</strong></td><td><strong>' + avg.turnaround.toFixed(2) + '</strong></td><td><strong>' + avg.response.toFixed(2) + '</strong></td></tr></tfoot>' +
    '</table>';
  }

  function bindCpuEvents(root, state) {
    const t = App.t.bind(App);

    root.querySelector('#simAlgo').addEventListener('change', e => {
      state.algorithm = e.target.value;
      state._dirty = true;
      const quantumWrap = root.querySelector('.sim-quantum-wrap');
      quantumWrap.style.display = state.algorithm === 'rr' ? '' : 'none';
      render();
    });

    root.querySelector('#simQuantum').addEventListener('input', e => {
      state.quantum = parseInt(e.target.value, 10);
      root.querySelector('#quantumValue').textContent = state.quantum;
      state._dirty = true;
      render();
    });

    root.querySelector('#simSpeed').addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay').addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep').addEventListener('click', () => step(state, root));
    root.querySelector('#simReset').addEventListener('click', () => reset(state, root));

    root.querySelector('#simAddProc').addEventListener('click', () => {
      const name = 'P' + (state.processes.length + 1);
      state.processes.push({ name, arrival: 0, burst: 1, priority: 1, _id: state.nextId++ });
      state._dirty = true;
      render();
    });

    root.querySelector('#simLoadSample').addEventListener('click', () => {
      state.processes = SimCore.CPU_SAMPLE_PROCESSES.map((p, i) => ({ ...p, _id: i }));
      state.nextId = SimCore.CPU_SAMPLE_PROCESSES.length;
      state._dirty = true;
      render();
    });

    root.querySelectorAll('.sim-proc-remove').forEach(btn => {
      btn.addEventListener('click', e => {
        const idx = parseInt(e.currentTarget.dataset.idx, 10);
        if (state.processes.length > 1) {
          state.processes.splice(idx, 1);
          state._dirty = true;
          render();
        }
      });
    });

    root.querySelectorAll('.sim-proc-name').forEach(input => {
      input.addEventListener('change', e => {
        const idx = parseInt(e.currentTarget.dataset.idx, 10);
        state.processes[idx].name = e.currentTarget.value.trim() || 'P' + (idx + 1);
        state._dirty = true;
        render();
      });
    });

    ['arrival', 'burst', 'priority'].forEach(field => {
      root.querySelectorAll('.sim-proc-' + field).forEach(input => {
        input.addEventListener('change', e => {
          const idx = parseInt(e.currentTarget.dataset.idx, 10);
          const val = parseInt(e.currentTarget.value, 10);
          if (!isNaN(val)) {
            state.processes[idx][field] = Math.max(field === 'burst' ? 1 : 0, val);
            state._dirty = true;
            render();
          }
        });
      });
    });

    // Keyboard shortcuts
    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    if (state.currentStep < state.timeline.length) {
      state.currentStep++;
      render();
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    state._dirty = true;
    render();
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      if (state.currentStep >= state.timeline.length) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      // Re-render just the gantt for performance
      const wrap = root.querySelector('.sim-gantt-wrap');
      const progressBar = root.querySelector('.sim-progress-bar i');
      if (wrap) wrap.innerHTML = renderGanttSVG(state);
      if (progressBar) progressBar.style.width = ((state.currentStep / state.timeline.length) * 100) + '%';
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  // Cleanup
  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  return cleanup;
}

// ============================================================
// RACE CONDITION MOUNT
// ============================================================
function mountRace(root) {
  const state = {
    increments: 5,
    mode: 'none',
    seed: 42,
    playing: false,
    speed: 3,
    currentStep: 0,
    result: null,
    steps: [],
  };

  function render() {
    const t = App.t.bind(App);
    const modeOptions = [
      { id: 'none', label: t('sim.race.mode.none') },
      { id: 'synchronized', label: t('sim.race.mode.synchronized') },
      { id: 'atomic', label: t('sim.race.mode.atomic') },
    ];

    if (!state.result || state._dirty) {
      state.result = SimCore.runRace(state.mode, state.increments, { seed: state.seed });
      state.steps = state.result.steps;
      state.currentStep = 0;
      state._dirty = false;
    }

    const progress = state.playing ? (state.currentStep / state.steps.length) : 0;

root.innerHTML =
      '<div class="page-head sim-head">' +
        '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
        '<h1>' + App.t('sim.race.title') + '</h1></div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<section class="card sim-controls">' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.race.increments') + '</span>' +
            '<input type="range" class="input sim-increments" id="simIncrements" min="1" max="20" value="' + state.increments + '" aria-label="' + t('sim.race.incrementsAria') + '">' +
            '<span class="sim-increments-value" id="incrementsValue">' + state.increments + '</span></label>' +
            '<label><span>' + t('sim.race.mode') + '</span>' +
            '<select class="select sim-mode" id="simMode" aria-label="' + t('sim.race.mode') + '">' +
              modeOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.mode ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('') +
            '</select></label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<label id="seedLabel" class="sim-seed-wrap" style="' + (state.mode === 'none' || state.mode === 'atomic' ? '' : 'display:none') + '">' +
              '<span>' + t('sim.race.seed') + '</span>' +
              '<input type="number" class="input sim-seed" id="simSeed" min="0" max="999999" value="' + state.seed + '" aria-label="' + t('sim.race.seedAria') + '">' +
            '</label>' +
            '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' +
              (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
            '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= state.steps.length ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
            '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
            '<label class="sim-speed-wrap">' +
              '<span>' + t('sim.controls.speed') + '</span>' +
              '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
              '<span class="sim-speed-value">' + state.speed + 'x</span>' +
            '</label>' +
          '</div>' +
          '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
        '</section>' +
        '<section class="card sim-race-steps">' +
          '<h3>' + t('sim.race.stepTitle') + '</h3>' +
          '<div class="sim-steps-table-wrap">' +
            renderStepsTable(state) +
          '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
          '<div class="sim-race-result">' +
            '<strong>' + t('sim.race.finalValue') + ':</strong> ' + state.result.finalValue +
            ' | <strong>' + t('sim.race.expectedValue') + ':</strong> ' + state.result.expectedValue +
            ' | ' + (state.result.lostUpdate ?
              '<span class="bad">' + t('sim.race.lostUpdate') + '</span>' :
              '<span class="ok">' + t('sim.race.noLostUpdate') + '</span>') +
          '</div>' +
          '<p class="sim-interview">' +
            '<strong>Liên hệ phỏng vấn:</strong><br>' +
            '• Thread interleaving: Thường được hỏi về race condition khi 2+ thread cập nhật cùng một biến không thread-safe.<br>' +
            '• Lost update: Thường xảy ra khi thread A đọc giá trị, thread B cập nhật giá trị, thread A ghi lại giá trị cũ.<br>' +
            '• Synchronized: Giải pháp phổ biến để tránh race condition, nhưng có thể gây deadlock nếu không cẩn thận.<br>' +
            '• AtomicInteger: Cung cấp thread-safe operations mà không cần lock, thường dùng cho counter đơn giản.<br>' +
          '</p>' +
        '</section>' +
      '</div>' +
    renderRelated(root, SIMS[1].related);
  
  bindRaceEvents(root, state);
  }

  function renderStepsTable(state) {
    const t = App.t.bind(App);
    if (!state.steps.length) return '<p class="muted">' + t('sim.relatedEmpty') + '</p>';

    const rows = state.steps.map((s, i) => {
      const isCurrent = state.playing && i === state.currentStep;
      const actionCls = s.action === 'STORE' ? 'store' : s.action === 'LOAD' ? 'load' : s.action === 'ADD' ? 'add' : s.action === 'BLOCKED' ? 'blocked' : s.action === 'CAS_SUCCESS' ? 'cas-ok' : 'cas-retry';
      return '<tr class="' + (isCurrent ? 'sim-step-current' : '') + '">' +
        '<td>' + (s.thread === 0 ? 'T1' : 'T2') + '</td>' +
        '<td><span class="sim-action ' + actionCls + '">' + App.esc(s.action) + '</span></td>' +
        '<td class="sim-value">' + s.value + '</td>' +
        '<td class="sim-expected">' + s.expected + '</td>' +
        '<td class="sim-note">' + App.esc(s.note || '') + '</td>' +
      '</tr>';
    }).join('');

    return '<table class="sim-steps-table">' +
      '<thead><tr><th>' + t('sim.race.thread') + '</th><th>' + t('sim.race.action') + '</th><th>' + t('sim.race.value') + '</th><th>' + t('sim.race.expected') + '</th><th>' + t('sim.race.note') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
    '</table>';
  }

  function bindRaceEvents(root, state) {
    const t = App.t.bind(App);

    root.querySelector('#simIncrements').addEventListener('input', e => {
      state.increments = parseInt(e.target.value, 10);
      root.querySelector('#incrementsValue').textContent = state.increments;
      state._dirty = true;
      render();
    });

    root.querySelector('#simMode').addEventListener('change', e => {
      state.mode = e.target.value;
      root.querySelector('#seedLabel').style.display = (state.mode === 'none' || state.mode === 'atomic') ? '' : 'none';
      state._dirty = true;
      render();
    });

    root.querySelector('#simSeed').addEventListener('change', e => {
      state.seed = parseInt(e.target.value, 10) || 0;
      state._dirty = true;
      render();
    });

    root.querySelector('#simSpeed').addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay').addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep').addEventListener('click', () => step(state, root));
    root.querySelector('#simReset').addEventListener('click', () => reset(state, root));

    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    if (state.currentStep < state.steps.length) {
      state.currentStep++;
      render();
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    state._dirty = true;
    render();
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      if (state.currentStep >= state.steps.length) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      const wrap = root.querySelector('.sim-steps-table-wrap');
      const progressBar = root.querySelector('.sim-progress-bar i');
      if (wrap) wrap.innerHTML = renderStepsTable(state);
      if (progressBar) progressBar.style.width = ((state.currentStep / state.steps.length) * 100) + '%';
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  return cleanup;
}

// ============================================================
// PAGING MOUNT
// ============================================================
function mountPaging(root) {
  const state = {
    refs: [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5],
    frames: 3,
    sampleKey: 'belady',
    playing: false,
    speed: 3,
    currentStep: 0,
    results: null,
    maxSteps: 0,
    showBelady: false,
  };

  function render() {
    const t = App.t.bind(App);
    const samples = Object.entries(SimCore.PAGE_SAMPLES).map(([key, s]) => ({ key, name: s.name }));

    if (!state.results || state._dirty) {
      state.results = SimCore.runAllPaging(state.refs, state.frames);
      state.maxSteps = state.refs.length;
      state.currentStep = 0;
      state._dirty = false;
    }

    const algos = ['fifo', 'lru', 'clock', 'opt'];
    const progress = state.playing ? (state.currentStep / state.maxSteps) : 0;

    root.innerHTML =
      '<div class="page-head sim-head">' +
        '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
        '<h1>' + App.t('sim.paging.title') + '</h1></div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<section class="card sim-controls">' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.paging.refs') + '</span>' +
            '<input type="text" class="input sim-refs" id="simRefs" value="' + App.esc(state.refs.join(',')) + '" aria-label="' + t('sim.paging.refsAria') + '">' +
            '</label>' +
            '<label class="sim-frames-wrap"><span>' + t('sim.paging.frames') + '</span>' +
            '<input type="number" class="input sim-frames" id="simFrames" min="1" max="10" value="' + state.frames + '" aria-label="' + t('sim.paging.framesAria') + '">' +
            '</label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.paging.sample') + '</span>' +
            '<select class="select sim-sample" id="simSample" aria-label="' + t('sim.paging.sampleAria') + '">' +
              samples.map(s => '<option value="' + s.key + '"' + (s.key === state.sampleKey ? ' selected' : '') + '>' + App.esc(s.name) + '</option>').join('') +
            '</select></label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<fieldset class="sim-algo-checks" aria-label="' + t('sim.paging.algorithms') + '">' +
              '<legend>' + t('sim.paging.algorithms') + '</legend>' +
              algos.map(a =>
                '<label class="sim-algo-label"><input type="checkbox" class="sim-algo-check" value="' + a + '" checked> ' + App.esc(t('sim.paging.algo.' + a)) + '</label>'
              ).join('') +
            '</fieldset>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' +
              (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
            '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= state.maxSteps ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
            '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
            '<label class="sim-speed-wrap">' +
              '<span>' + t('sim.controls.speed') + '</span>' +
              '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
              '<span class="sim-speed-value">' + state.speed + 'x</span>' +
            '</label>' +
          '</div>' +
          '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
          '<div class="sim-belady">' +
            '<button type="button" class="btn sm sim-belady-btn" id="simBelady">' + t('sim.paging.beladyRun') + '</button>' +
            '<p class="small muted sim-belady-desc">' + t('sim.paging.beladyDesc') + '</p>' +
          '</div>' +
        '</section>' +
        '<section class="card sim-paging-grid">' +
          '<h3>' + t('sim.paging.gridTitle') + '</h3>' +
          '<div class="sim-grid-wrap" role="img" aria-label="' + t('sim.paging.gridTitle') + '">' +
            renderGridSVG(state) +
          '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
          '<div class="sim-paging-legend">' + renderLegend() + '</div>' +
          '<div class="sim-paging-summary">' + renderSummary(state) + '</div>' +
        '</section>' +
      '</div>' +
      renderRelated(root, SIMS[2].related);

    bindPagingEvents(root, state);
  }

  function renderGridSVG(state) {
    if (!state.results) return '<div class="sim-grid-empty">' + App.t('sim.paging.gridTitle') + '</div>';

    const t = App.t.bind(App);
    const algos = ['fifo', 'lru', 'clock', 'opt'];
    const enabledAlgos = algos.filter(a => {
      const chk = root.querySelector('.sim-algo-check[value="' + a + '"]');
      return chk ? chk.checked : true;
    });
    if (!enabledAlgos.length) return '<div class="sim-grid-empty">' + t('sim.relatedEmpty') + '</div>';

    const stepsToShow = state.playing ? state.currentStep + 1 : state.maxSteps;
    const colWidth = 48;
    const rowHeight = 36;
    const headerHeight = 40;
    const algoLabelWidth = 100;
    const stepLabelWidth = 44;
    const numFrames = state.frames;
    const totalWidth = stepLabelWidth + algoLabelWidth + stepsToShow * colWidth + 20;
    const totalHeight = headerHeight + enabledAlgos.length * (numFrames + 1) * rowHeight + 20;

    // Color scheme
    const hitColor = 'var(--ok)';
    const missColor = 'var(--bad)';
    const victimColor = 'var(--warn)';
    const emptyColor = 'var(--surface-2)';
    const textColor = 'var(--text)';
    const mutedColor = 'var(--muted)';
    const borderColor = 'var(--border)';

    let svg = '<svg class="sim-paging-svg" viewBox="0 0 ' + totalWidth + ' ' + totalHeight + '" preserveAspectRatio="none">';

    // Column headers (step numbers)
    svg += '<g class="sim-paging-col-headers" font-family="var(--mono)" font-size="10" fill="' + mutedColor + '" text-anchor="middle">';
    for (let s = 0; s < stepsToShow; s++) {
      const x = stepLabelWidth + algoLabelWidth + s * colWidth + colWidth / 2;
      svg += '<text x="' + x + '" y="' + (headerHeight - 8) + '">' + s + '</text>';
    }
    svg += '</g>';

    // Row for referenced page at each step
    svg += '<g class="sim-paging-ref-row" font-family="var(--mono)" font-size="11" fill="' + textColor + '" text-anchor="middle" font-weight="600">';
    for (let s = 0; s < stepsToShow; s++) {
      const x = stepLabelWidth + algoLabelWidth + s * colWidth + colWidth / 2;
      const y = headerHeight + rowHeight / 2 + 4;
      const stepData = state.results.fifo.steps[s]; // All algos have same refs
      const page = stepData ? stepData.page : '';
      const isHit = stepData ? stepData.hit : false;
      svg += '<text x="' + x + '" y="' + y + '" fill="' + (isHit ? hitColor : missColor) + '">' + page + '</text>';
    }
    svg += '<text x="' + (stepLabelWidth / 2) + '" y="' + y + '" font-size="9" fill="' + mutedColor + '" text-anchor="middle">' + t('sim.paging.page') + '</text>';
    svg += '</g>';

    // Algorithm rows
    enabledAlgos.forEach((algo, algoIdx) => {
      const result = state.results[algo];
      const baseY = headerHeight + rowHeight + algoIdx * (numFrames + 1) * rowHeight;

      // Algorithm label
      svg += '<text x="' + (stepLabelWidth + 8) + '" y="' + (baseY + rowHeight / 2 + 4) + '" font-size="11" fill="' + textColor + '" font-weight="600" font-family="var(--sans)" text-anchor="start">' + App.esc(t('sim.paging.algo.' + algo)) + '</text>';

      // Step label column
      svg += '<text x="' + (stepLabelWidth / 2) + '" y="' + (baseY + rowHeight / 2 + 4) + '" font-size="9" fill="' + mutedColor + '" text-anchor="middle" font-family="var(--sans)">' + t('sim.paging.framesLabel') + '</text>';

      // Frame rows
      for (let f = 0; f < numFrames; f++) {
        const y = baseY + rowHeight + f * rowHeight;

        // Frame label
        svg += '<text x="' + (stepLabelWidth + algoLabelWidth - 8) + '" y="' + (y + rowHeight / 2 + 4) + '" font-size="9" fill="' + mutedColor + '" text-anchor="end" font-family="var(--mono)">F' + f + '</text>';

        // Frame cells for each step
        for (let s = 0; s < stepsToShow; s++) {
          const x = stepLabelWidth + algoLabelWidth + s * colWidth;
          const stepData = result.steps[s];
          const frameVal = stepData ? stepData.frames[f] : -1;
          const isHit = stepData ? stepData.hit : false;
          const isVictim = stepData && !isHit && stepData.victimIndex === f;
          const isEmpty = frameVal === -1;

          let fill = emptyColor;
          let stroke = borderColor;
          let strokeWidth = 1;
          let textFill = mutedColor;
          let showText = '';

          if (!isEmpty) {
            showText = frameVal;
            if (isVictim) {
              fill = victimColor + '33'; // Light warning background
              stroke = victimColor;
              strokeWidth = 2;
              textFill = textColor;
            } else if (isHit && stepData.page === frameVal) {
              // This frame contains the referenced page (hit)
              fill = hitColor + '22';
              stroke = hitColor;
              strokeWidth = 1.5;
              textFill = textColor;
            } else {
              // Normal frame content
              fill = 'var(--surface)';
              stroke = borderColor;
              strokeWidth = 1;
              textFill = textColor;
            }
          }

          svg += '<rect x="' + x + '" y="' + y + '" width="' + (colWidth - 2) + '" height="' + (rowHeight - 4) + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + strokeWidth + '" rx="3"/>';
          if (showText) {
            svg += '<text x="' + (x + colWidth / 2) + '" y="' + (y + rowHeight / 2 + 4) + '" font-size="11" fill="' + textFill + '" text-anchor="middle" font-family="var(--mono)" font-weight="600">' + showText + '</text>';
          }
        }
      }

      // Summary row for this algorithm
      const summaryY = baseY + (numFrames + 1) * rowHeight - rowHeight / 2;
      svg += '<text x="' + (stepLabelWidth + algoLabelWidth + stepsToShow * colWidth + 16) + '" y="' + (summaryY + 4) + '" font-size="10" fill="' + textColor + '" text-anchor="start" font-family="var(--mono)">' +
        t('sim.paging.faults') + ': ' + result.totalFaults + '  ' +
        t('sim.paging.hits') + ': ' + result.totalHits + '  ' +
        t('sim.paging.rate') + ': ' + (result.faultRate * 100).toFixed(1) + '%' +
        '</text>';
    });

    svg += '</svg>';
    return svg;
  }

  function renderLegend() {
    const t = App.t.bind(App);
    return '<div class="sim-legend">' +
      '<span class="sim-legend-item"><span class="sim-legend-color" style="background:var(--ok);opacity:0.3;border:1px solid var(--ok)"></span>' + t('sim.paging.legendHit') + '</span>' +
      '<span class="sim-legend-item"><span class="sim-legend-color" style="background:var(--bad);opacity:0.3;border:1px solid var(--bad)"></span>' + t('sim.paging.legendMiss') + '</span>' +
      '<span class="sim-legend-item"><span class="sim-legend-color" style="background:var(--warn);opacity:0.3;border:2px solid var(--warn)"></span>' + t('sim.paging.legendVictim') + '</span>' +
      '<span class="sim-legend-item"><span class="sim-legend-color" style="background:var(--surface-2);border:1px solid var(--border)"></span>' + t('sim.paging.legendEmpty') + '</span>' +
    '</div>';
  }

  function renderSummary(state) {
    const t = App.t.bind(App);
    if (!state.results) return '';
    const algos = ['fifo', 'lru', 'clock', 'opt'];
    const rows = algos.map(algo => {
      const r = state.results[algo];
      const badge = algo === 'fifo' && state.frames === 4 && state.refs.length === 12 && r.totalFaults > state.results.fifo.totalFaults ? ' <span class="bad">⚠ Belady</span>' : '';
      return '<tr>' +
        '<td><strong>' + App.esc(t('sim.paging.algo.' + algo)) + '</strong></td>' +
        '<td class="bad">' + r.totalFaults + '</td>' +
        '<td class="ok">' + r.totalHits + '</td>' +
        '<td>' + (r.faultRate * 100).toFixed(1) + '%</td>' +
      '</tr>';
    }).join('');
    return '<table class="sim-summary-table">' +
      '<thead><tr><th>' + t('sim.paging.algorithms') + '</th><th>' + t('sim.paging.faults') + '</th><th>' + t('sim.paging.hits') + '</th><th>' + t('sim.paging.rate') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
    '</table>';
  }

  function bindPagingEvents(root, state) {
    const t = App.t.bind(App);

    root.querySelector('#simRefs').addEventListener('change', e => {
      const val = e.target.value.trim();
      if (val) {
        state.refs = val.split(',').map(s => parseInt(s.trim(), 10)).filter(n => !isNaN(n));
        state.sampleKey = 'custom';
        state._dirty = true;
        render();
      }
    });

    root.querySelector('#simFrames').addEventListener('change', e => {
      const val = parseInt(e.target.value, 10);
      if (!isNaN(val) && val >= 1 && val <= 10) {
        state.frames = val;
        state._dirty = true;
        render();
      }
    });

    root.querySelector('#simSample').addEventListener('change', e => {
      const key = e.target.value;
      const sample = SimCore.PAGE_SAMPLES[key];
      if (sample) {
        state.refs = [...sample.refs];
        state.frames = sample.frames;
        state.sampleKey = key;
        root.querySelector('#simRefs').value = state.refs.join(',');
        root.querySelector('#simFrames').value = state.frames;
        state._dirty = true;
        render();
      }
    });

    root.querySelectorAll('.sim-algo-check').forEach(chk => {
      chk.addEventListener('change', () => render());
    });

    root.querySelector('#simSpeed').addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay').addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep').addEventListener('click', () => step(state, root));
    root.querySelector('#simReset').addEventListener('click', () => reset(state, root));
    root.querySelector('#simBelady').addEventListener('click', () => runBeladyDemo(state, root));

    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    if (state.currentStep < state.maxSteps) {
      state.currentStep++;
      render();
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    state._dirty = true;
    render();
  }

  function runBeladyDemo(state, root) {
    // Run FIFO with 3 frames and 4 frames for the Belady sequence
    const beladyRefs = [1, 2, 3, 4, 1, 2, 5, 1, 2, 3, 4, 5];
    const r3 = SimCore.runFIFO(beladyRefs, 3);
    const r4 = SimCore.runFIFO(beladyRefs, 4);
    alert(App.t('sim.paging.beladyTitle') + '\n\n' +
      'Reference: ' + beladyRefs.join(', ') + '\n' +
      '3 frames: ' + r3.totalFaults + ' faults\n' +
      '4 frames: ' + r4.totalFaults + ' faults\n\n' +
      (r4.totalFaults > r3.totalFaults ? '⚠ Belady anomaly confirmed: more frames → more faults!' : 'No anomaly with this sequence.'));
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      if (state.currentStep >= state.maxSteps) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      // Re-render just the grid for performance
      const wrap = root.querySelector('.sim-grid-wrap');
      const progressBar = root.querySelector('.sim-progress-bar i');
      const summary = root.querySelector('.sim-paging-summary');
      if (wrap) wrap.innerHTML = renderGridSVG(state);
      if (progressBar) progressBar.style.width = ((state.currentStep / state.maxSteps) * 100) + '%';
      if (summary) summary.innerHTML = renderSummary(state);
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  return cleanup;
}

// ============================================================
// DEADLOCK MOUNT
// ============================================================
function mountDeadlock(root) {
  const t = App.t.bind(App);
  const scenarios = SimCore.DEADLOCK_SCENARIOS;
  const scenarioIds = Object.keys(scenarios);
  const fixOptions = [
    { id: 'none', label: t('sim.deadlock.fix.none') },
    { id: 'lock-ordering', label: t('sim.deadlock.fix.lockordering') },
    { id: 'trylock', label: t('sim.deadlock.fix.trylock') },
  ];
  const state = {
    scenarioId: scenarioIds[0],
    fix: 'none',
    playing: false,
    speed: 3,
    currentStep: 0,
    edges: [],
    result: { deadlock: false, cycle: null },
    cycleNodes: new Set(),
    cycleEdges: new Set(),
  };

  function recompute() {
    const s = scenarios[state.scenarioId];
    let edges = s.edges.map(e => ({ ...e }));
    if (state.fix !== 'none') {
      const fixed = SimCore.applyFix({ nodes: s.nodes, edges }, state.fix);
      edges = fixed.edges;
    }
    state.edges = edges;
    state.result = SimCore.detectDeadlock({ nodes: s.nodes, edges });
    state.cycleNodes = new Set();
    state.cycleEdges = new Set();
    const cycle = state.result.cycle;
    if (cycle) {
      for (let i = 0; i < cycle.length - 1; i++) {
        state.cycleNodes.add(cycle[i]);
        state.cycleEdges.add(cycle[i] + '|' + cycle[i + 1]);
      }
    }
    state.currentStep = 0;
  }

  function nodePos(s, width, height) {
    const pos = {};
    const threads = s.nodes.filter(n => n.type === 'thread');
    const locks = s.nodes.filter(n => n.type === 'lock');
    const threadX = 100;
    const lockX = width - 120;
    const startY = 90;
    const gap = Math.max(50, Math.floor((height - 180) / Math.max(1, Math.max(threads.length, locks.length) - 1)));
    threads.forEach((n, i) => { pos[n.id] = { x: threadX, y: startY + i * gap }; });
    locks.forEach((n, i) => { pos[n.id] = { x: lockX, y: startY + i * gap }; });
    return pos;
  }

  function renderGraph(s) {
    const width = Math.max(720, s.nodes.length * 120);
    const height = Math.max(440, 300);
    const pos = nodePos(s, width, height);

    let svg = '<svg class="sim-deadlock-svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="img" aria-label="' + App.esc(t('sim.deadlock.title')) + '">';
    svg += '<defs><marker id="sim-deadlock-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto"><polygon points="0,0 8,3 0,6" fill="var(--muted)"/></marker></defs>';

    const visibleEdges = state.edges.slice(0, state.currentStep);

    // edges
    for (const e of visibleEdges) {
      const p1 = pos[e.from], p2 = pos[e.to];
      if (!p1 || !p2) continue;
      const inCycle = state.cycleEdges.has(e.from + '|' + e.to);
      const stroke = inCycle ? 'var(--bad)' : (e.type === 'request' ? 'var(--info)' : 'var(--ok)');
      const dash = (e.type === 'request' && !inCycle) ? 'stroke-dasharray="5,5"' : '';
      const sw = inCycle ? '3' : '1.6';
      svg += '<line class="sim-deadlock-edge" x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" stroke="' + stroke + '" stroke-width="' + sw + '" ' + dash + ' marker-end="url(#sim-deadlock-arrow)"/>';
    }

    // nodes: locks first then threads so threads draw on top of crossing edges is fine
    s.nodes.forEach(n => {
      const p = pos[n.id];
      const inCycle = state.cycleNodes.has(n.id);
      const isThread = n.type === 'thread';
      const r = isThread ? 24 : 20;
      const fill = inCycle ? 'var(--bad-soft)' : (isThread ? 'var(--surface-2)' : 'var(--surface-2)');
      const stroke = inCycle ? 'var(--bad)' : 'var(--border)';
      const sw = inCycle ? '3' : '1.4';
      const shape = isThread
        ? '<circle class="sim-deadlock-node" cx="' + p.x + '" cy="' + p.y + '" r="' + r + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>'
        : '<rect class="sim-deadlock-node" x="' + (p.x - r) + '" y="' + (p.y - r) + '" width="' + (r * 2) + '" height="' + (r * 2) + '" rx="6" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + sw + '"/>';
      svg += shape;
      svg += '<text x="' + p.x + '" y="' + (p.y + 4) + '" font-size="11" fill="var(--text)" text-anchor="middle" font-family="var(--mono)" font-weight="600" pointer-events="none">' + App.esc(n.label) + '</text>';
      // type tag
      svg += '<text x="' + p.x + '" y="' + (p.y - r - 8) + '" font-size="9" fill="var(--muted)" text-anchor="middle" font-family="var(--sans)" pointer-events="none">' + App.esc(isThread ? t('sim.deadlock.node.thread') : t('sim.deadlock.node.lock')) + '</text>';
    });

    svg += '</svg>';
    return svg;
  }

  function render() {
    const s = scenarios[state.scenarioId];
    const progress = state.edges.length ? (state.currentStep / state.edges.length) : 0;
    const deadlock = state.result.deadlock;

    const fixSelect = fixOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.fix ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('');
    const scenarioSelect = scenarioIds.map(id => {
      const sc = scenarios[id];
      return '<option value="' + id + '"' + (id === state.scenarioId ? ' selected' : '') + '>' + App.esc(sc.title) + '</option>';
    }).join('');

    const jstack = deadlock ? SimCore.formatJstack({ cycle: state.result.cycle, nodes: s.nodes, edges: state.edges }) : '';
    const statusHtml = deadlock
      ? '<span class="bad">' + App.esc(t('sim.deadlock.status.deadlock')) + '</span>'
      : (state.fix !== 'none' ? '<span class="ok">' + App.esc(t('sim.deadlock.status.ok')) + '</span>' : '<span class="muted">' + App.esc(t('sim.deadlock.status.analyzing')) + '</span>');

    const legend = [
      { label: t('sim.deadlock.edge.wait'), cls: 'info', dash: true },
      { label: t('sim.deadlock.edge.hold'), cls: 'ok', dash: false },
      { label: t('sim.deadlock.edge.cycle'), cls: 'bad', dash: false },
    ].map(l =>
      '<span class="sim-deadlock-leg"><span class="sim-deadlock-leg-line ' + l.cls + (l.dash ? ' sim-deadlock-leg-dash' : '') + '"></span>' + App.esc(l.label) + '</span>'
    ).join('');

root.innerHTML =
      '<div class="page-head sim-head">' +
        '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
        '<h1>' + App.esc(t('sim.deadlock.title')) + '</h1></div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<section class="card sim-controls sim-deadlock-controls">' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.deadlock.scenario') + '</span>' +
            '<select class="select sim-scenario" id="simScenario" aria-label="' + t('sim.deadlock.scenario') + '">' +
              scenarioSelect +
            '</select></label>' +
            '<label><span>' + t('sim.deadlock.fix') + '</span>' +
            '<select class="select sim-fix" id="simFix" aria-label="' + t('sim.deadlock.fix') + '">' +
              fixSelect +
            '</select></label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<button type="button" class="btn primary sim-apply" id="simApply" aria-label="' + t('sim.deadlock.apply') + '">' + t('sim.deadlock.apply') + '</button>' +
            '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
            '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= state.edges.length ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
            '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
            '<label class="sim-speed-wrap">' +
              '<span>' + t('sim.controls.speed') + '</span>' +
              '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
              '<span class="sim-speed-value">' + state.speed + 'x</span>' +
            '</label>' +
          '</div>' +
          '<div class="sim-deadlock-status"><strong>' + t('sim.deadlock.status.deadlock').replace(/⚠ PHÁT HIỆN DEADLOCK — có vòng chờ/, 'Trạng thái:') + '</strong> ' + statusHtml + '</div>' +
            '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
          '</section>' +
        '<section class="card sim-deadlock-graph">' +
          '<h3>' + t('sim.deadlock.title') + '</h3>' +
          '<div class="sim-deadlock-wrap" id="simDeadlockGraph">' + renderGraph(s) + '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
          '<div class="sim-deadlock-legend">' + legend + '</div>' +
        '</section>' +
        '<section class="card sim-deadlock-jstack">' +
          '<h3>' + t('sim.deadlock.jstack') + '</h3>' +
          '<pre class="sim-deadlock-jstack-pre">' + (jstack ? App.esc(jstack) : '<span class="muted">Không có deadlock để hiển thị thread dump.</span>') + '</pre>' +
        '</section>' +
      '</div>' +
      renderRelated(root, SIMS[2].related) +
      '<p class="sim-interview" style="margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border);">' +
        '<strong>Liên hệ phỏng vấn:</strong><br>' +
        '• Resource allocation graph: Phản ánh cấu trúc tài nguyên và vòng chờ (wait-for graph).<br>' +
        '• Coffman conditions: 4 điều kiện cần đồng thời xảy ra để deadlock xảy ra (mutual exclusion, hold-and-wait, no-preemption, circular wait).<br>' +
        '• Livelock vs starvation: Livelock xảy ra khi các tiến trình liên tục thay đổi trạng thái mà không tiến triển, starvation xảy ra khi tiến trình không được cấp quyền truy cập tài nguyên cần thiết.<br>' +
        '• Lock ordering: Áp dụng thứ tự cố định khi giải phóng lock để tránh deadlock, nhưng không linh hoạt cho mọi trường hợp.<br>' +
        '• TryLock timeout: Dùng tryLock với timeout để tránh deadlock trong trường hợp thread A giữ lock và thread B cố gắng lấy lock.<br>' +
        '• Phân tích chu trình deadlock: Dùng jstack hoặc thread dump để xác định vòng chờ (wait-for cycle) và xác định các luồng và khóa liên quan.<br>' +
        '• Phân tích deadlock thực tế: Thường xuyên gặp deadlock khi có nhiều luồng cập nhật đồng bộ dữ liệu chung (shared data) mà không có đồng bộ hóa thích hợp.<br>' +
      '</p>' +
    '</div>' +
    renderRelated(root, SIMS[2].related);
  
  bindDeadlockEvents(root, state, s);

    bindDeadlockEvents(root, state, s);
  }

  function bindDeadlockEvents(root, state, s) {
    const t = App.t.bind(App);

    root.querySelector('#simScenario').addEventListener('change', e => {
      state.scenarioId = e.target.value;
      state.fix = 'none';
      root.querySelector('#simFix').value = 'none';
      recompute();
      render();
    });

    root.querySelector('#simFix').addEventListener('change', e => {
      state.fix = e.target.value;
      recompute();
      render();
    });

    root.querySelector('#simApply').addEventListener('click', () => {
      recompute();
      render();
    });

    root.querySelector('#simSpeed').addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay').addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep').addEventListener('click', () => step(state, root));
    root.querySelector('#simReset').addEventListener('click', () => reset(state, root));

    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    if (state.currentStep < state.edges.length) {
      state.currentStep++;
      const wrap = root.querySelector('#simDeadlockGraph');
      if (wrap) wrap.innerHTML = renderGraph(scenarios[state.scenarioId]);
      const progressBar = root.querySelector('.sim-progress-bar i');
      const progress = state.edges.length ? (state.currentStep / state.edges.length) : 0;
      if (progressBar) progressBar.style.width = (progress * 100) + '%';
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    render();
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      if (state.currentStep >= state.edges.length) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      const wrap = root.querySelector('#simDeadlockGraph');
      const progressBar = root.querySelector('.sim-progress-bar i');
      if (wrap) wrap.innerHTML = renderGraph(scenarios[state.scenarioId]);
      if (progressBar) {
        const progress = state.edges.length ? (state.currentStep / state.edges.length) : 0;
        progressBar.style.width = (progress * 100) + '%';
      }
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  recompute();
  render();
  return cleanup;
}

// ============================================================
// TCP HANDSHAKE & TIME_WAIT MOUNT
// ============================================================
function mountTcp(root) {
  const t = App.t.bind(App);
  const modeOptions = [
    { id: 'single', label: t('sim.tcp.mode.single') },
    { id: 'short', label: t('sim.tcp.mode.short') },
    { id: 'pooled', label: t('sim.tcp.mode.pooled') },
  ];

  const state = {
    mode: 'single',
    clientIsn: SimCore.TCP_DEFAULT_CLIENT_ISN,
    serverIsn: SimCore.TCP_DEFAULT_SERVER_ISN,
    dataBytes: 0,
    connections: 20,
    intervalMs: 10,
    msl: 30,
    poolSize: 2,
    playing: false,
    speed: 3,
    currentStep: 0,
    result: null,
    steps: [],
    shortResult: null,
    pooledResult: null,
  };

  function recompute() {
    if (state.mode === 'single') {
      state.result = SimCore.runTcpConnection({
        clientIsn: state.clientIsn,
        serverIsn: state.serverIsn,
        dataBytes: state.dataBytes,
      });
      state.steps = state.result.steps;
    } else if (state.mode === 'short') {
      state.shortResult = SimCore.simulateShortConnections({
        numConnections: state.connections,
        intervalMs: state.intervalMs,
        mslSeconds: state.msl,
      });
    } else if (state.mode === 'pooled') {
      state.pooledResult = SimCore.simulatePooledConnections({
        numRequests: state.connections,
        numConnections: state.poolSize,
      });
    }
    state.currentStep = 0;
  }

  function render() {
    const modeSelectHtml = modeOptions.map(o =>
      '<option value="' + o.id + '"' + (o.id === state.mode ? ' selected' : '') + '>' + App.esc(o.label) + '</option>'
    ).join('');

    const isSingle = state.mode === 'single';
    const isShort = state.mode === 'short';
    const isPooled = state.mode === 'pooled';

    let mainContent = '';
    let progress = 0;
    let maxSteps = 0;

    if (isSingle) {
      maxSteps = state.steps.length;
      progress = state.playing ? (state.currentStep / maxSteps) : 0;
      mainContent =
        '<section class="card sim-tcp-sequence">' +
          '<h3>' + t('sim.tcp.sequenceTitle') + '</h3>' +
          '<div class="sim-sequence-wrap" id="simSequenceWrap">' + renderSequenceSVG(state) + '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
        '</section>' +
        '<section class="card sim-tcp-states">' +
          '<h3>' + t('sim.tcp.stateTitle') + '</h3>' +
          '<div class="sim-states-grid">' +
            '<div class="sim-state-panel">' +
              '<h4>' + t('sim.tcp.client') + '</h4>' +
              renderStatePanel(state, 'client') +
            '</div>' +
            '<div class="sim-state-panel">' +
              '<h4>' + t('sim.tcp.server') + '</h4>' +
              renderStatePanel(state, 'server') +
            '</div>' +
          '</div>' +
        '</section>';
    } else if (isShort) {
      maxSteps = state.connections;
      progress = state.playing ? (state.currentStep / maxSteps) : 0;
      mainContent =
        '<section class="card sim-tcp-short-stats">' +
          '<h3>' + t('sim.tcp.statsTitle') + '</h3>' +
          '<div class="sim-short-grid">' +
            renderShortStats(state) +
          '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
          '<div class="sim-tcp-short-chart-wrap" id="simShortChartWrap">' + renderShortChartSVG(state) + '</div>' +
        '</section>';
    } else if (isPooled) {
      maxSteps = state.connections;
      progress = state.playing ? (state.currentStep / maxSteps) : 0;
      mainContent =
        '<section class="card sim-tcp-pooled-stats">' +
          '<h3>' + t('sim.tcp.statsTitle') + ' (Pool / Keep-alive)</h3>' +
          '<div class="sim-pooled-grid">' +
            renderPooledStats(state) +
          '</div>' +
          '<div class="sim-progress-bar" role="progressbar" aria-valuenow="' + Math.round(progress * 100) + '" aria-valuemin="0" aria-valuemax="100">' +
            '<i style="width:' + (progress * 100) + '%"></i>' +
          '</div>' +
          '<div class="sim-tcp-pooled-chart-wrap" id="simPooledChartWrap">' + renderPooledChartSVG(state) + '</div>' +
        '</section>';
    }

    root.innerHTML =
      '<div class="page-head sim-head">' +
        '<div><a class="link-btn" href="#/sim">' + App.t('sim.back') + '</a>' +
        '<h1>' + App.t('sim.tcp.title') + '</h1></div>' +
      '</div>' +
      '<div class="sim-layout">' +
        '<section class="card sim-controls">' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.tcp.mode') + '</span>' +
            '<select class="select sim-mode" id="simMode" aria-label="' + t('sim.tcp.mode') + '">' +
              modeSelectHtml +
            '</select></label>' +
          '</div>' +
          (isSingle ?
            '<div class="sim-control-row">' +
              '<label><span>' + t('sim.tcp.clientIsn') + '</span>' +
              '<input type="number" class="input sim-client-isn" id="simClientIsn" min="0" max="4294967295" value="' + state.clientIsn + '" aria-label="' + t('sim.tcp.clientIsnAria') + '">' +
              '</label>' +
              '<label><span>' + t('sim.tcp.serverIsn') + '</span>' +
              '<input type="number" class="input sim-server-isn" id="simServerIsn" min="0" max="4294967295" value="' + state.serverIsn + '" aria-label="' + t('sim.tcp.serverIsnAria') + '">' +
              '</label>' +
            '</div>' +
            '<div class="sim-control-row">' +
              '<label><span>' + t('sim.tcp.dataBytes') + '</span>' +
              '<input type="number" class="input sim-data-bytes" id="simDataBytes" min="0" max="10000" value="' + state.dataBytes + '" aria-label="' + t('sim.tcp.dataBytesAria') + '">' +
              '</label>' +
            '</div>' : '') +
          (isShort ?
            '<div class="sim-control-row">' +
              '<label><span>' + t('sim.tcp.connections') + '</span>' +
              '<input type="number" class="input sim-connections" id="simConnections" min="1" max="100" value="' + state.connections + '" aria-label="' + t('sim.tcp.connectionsAria') + '">' +
              '</label>' +
              '<label><span>' + t('sim.tcp.intervalMs') + '</span>' +
              '<input type="number" class="input sim-interval" id="simInterval" min="1" max="1000" value="' + state.intervalMs + '" aria-label="' + t('sim.tcp.intervalMsAria') + '">' +
              '</label>' +
              '<label><span>' + t('sim.tcp.msl') + '</span>' +
              '<input type="number" class="input sim-msl" id="simMsl" min="30" max="120" value="' + state.msl + '" aria-label="' + t('sim.tcp.mslAria') + '">' +
              '</label>' +
            '</div>' : '') +
          (isPooled ?
            '<div class="sim-control-row">' +
              '<label><span>' + t('sim.tcp.connections') + '</span>' +
              '<input type="number" class="input sim-connections" id="simConnections" min="1" max="100" value="' + state.connections + '" aria-label="' + t('sim.tcp.connectionsAria') + '">' +
              '</label>' +
              '<label><span>' + t('sim.tcp.poolSize') + '</span>' +
              '<input type="number" class="input sim-pool-size" id="simPoolSize" min="1" max="10" value="' + state.poolSize + '" aria-label="' + t('sim.tcp.poolSizeAria') + '">' +
              '</label>' +
            '</div>' : '') +
          '<div class="sim-control-row">' +
            '<button type="button" class="btn primary sim-play" id="simPlay" aria-label="' + (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '">' +
              (state.playing ? t('sim.controls.pause') : t('sim.controls.play')) + '</button>' +
            '<button type="button" class="btn sim-step" id="simStep" aria-label="' + t('sim.controls.step') + '"' + (state.currentStep >= maxSteps ? ' disabled' : '') + '>' + t('sim.controls.step') + '</button>' +
            '<button type="button" class="btn sim-reset" id="simReset" aria-label="' + t('sim.controls.reset') + '">' + t('sim.controls.reset') + '</button>' +
            '<label class="sim-speed-wrap">' +
              '<span>' + t('sim.controls.speed') + '</span>' +
              '<input type="range" class="input sim-speed" id="simSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + t('sim.controls.speedAria') + '">' +
              '<span class="sim-speed-value">' + state.speed + 'x</span>' +
            '</label>' +
          '</div>' +
          '<p class="small muted sim-shortcuts">' + t('sim.controls.shortcuts') + '</p>' +
          '<div class="sim-tcp-interview"><strong>' + t('sim.tcp.relatedInterview') + '</strong></div>' +
        '</section>' +
        '<section class="card sim-tcp-main">' +
          mainContent +
        '</section>' +
      '</div>' +
      renderRelated(root, SIMS[3].related);

    bindTcpEvents(root, state);
  }

  function renderSequenceSVG(state) {
    if (!state.steps.length) return '<div class="sim-sequence-empty">' + t('sim.tcp.sequenceTitle') + '</div>';

    const stepsToShow = state.playing ? state.currentStep + 1 : state.steps.length;
    const visibleSteps = state.steps.slice(0, stepsToShow);

    // Layout constants
    const leftX = 80;    // Client column
    const rightX = 520;  // Server column
    const centerX = 300; // Arrow path center
    const startY = 60;
    const stepHeight = 70;
    const width = 600;
    const height = startY + visibleSteps.length * stepHeight + 60;

    let svg = '<svg class="sim-tcp-sequence-svg" viewBox="0 0 ' + width + ' ' + height + '" preserveAspectRatio="none" role="img" aria-label="' + App.esc(t('sim.tcp.sequenceTitle')) + '">';
    svg += '<defs>' +
      '<marker id="tcp-arrow" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--text)"/></marker>' +
      '<marker id="tcp-arrow-ack" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--info)"/></marker>' +
      '<marker id="tcp-arrow-fin" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto"><polygon points="0,0 10,3.5 0,7" fill="var(--warn)"/></marker>' +
    '</defs>';

    // Vertical lifelines
    svg += '<line class="sim-tcp-lifeline" x1="' + leftX + '" y1="' + startY + '" x2="' + leftX + '" y2="' + (height - 40) + '" stroke="var(--border)" stroke-width="2" stroke-dasharray="8,4"/>';
    svg += '<line class="sim-tcp-lifeline" x1="' + rightX + '" y1="' + startY + '" x2="' + rightX + '" y2="' + (height - 40) + '" stroke="var(--border)" stroke-width="2" stroke-dasharray="8,4"/>';

    // Labels at top
    svg += '<text x="' + leftX + '" y="' + (startY - 20) + '" font-size="13" fill="var(--text)" text-anchor="middle" font-weight="600" font-family="var(--sans)">' + App.esc(t('sim.tcp.client')) + '</text>';
    svg += '<text x="' + rightX + '" y="' + (startY - 20) + '" font-size="13" fill="var(--text)" text-anchor="middle" font-weight="600" font-family="var(--sans)">' + App.esc(t('sim.tcp.server')) + '</text>';

    // State labels on the left
    let lastClientState = '';
    let lastServerState = '';
    let clientStateY = startY;
    let serverStateY = startY;

    visibleSteps.forEach((s, idx) => {
      const y = startY + idx * stepHeight;
      const seg = s.segment;
      const isClientToServer = seg && seg.from === 'client';
      const fromX = isClientToServer ? leftX : rightX;
      const toX = isClientToServer ? rightX : leftX;
      const fromLabel = isClientToServer ? t('sim.tcp.client') : t('sim.tcp.server');
      const toLabel = isClientToServer ? t('sim.tcp.server') : t('sim.tcp.client');

      // Draw state changes before this step
      if (s.clientState && s.clientState.state !== lastClientState) {
        lastClientState = s.clientState.state;
        clientStateY = y - 10;
        svg += '<text x="' + (leftX - 10) + '" y="' + clientStateY + '" font-size="10" fill="var(--accent)" text-anchor="end" font-family="var(--mono)" font-weight="600">' + App.esc(lastClientState) + '</text>';
        svg += '<line x1="' + (leftX - 5) + '" y1="' + (y - 12) + '" x2="' + (leftX + 5) + '" y2="' + (y - 12) + '" stroke="var(--accent)" stroke-width="1" stroke-dasharray="4,2"/>';
      }
      if (s.serverState && s.serverState.state !== lastServerState) {
        lastServerState = s.serverState.state;
        serverStateY = y - 10;
        svg += '<text x="' + (rightX + 10) + '" y="' + serverStateY + '" font-size="10" fill="var(--accent)" text-anchor="start" font-family="var(--mono)" font-weight="600">' + App.esc(lastServerState) + '</text>';
        svg += '<line x1="' + (rightX - 5) + '" y1="' + (y - 12) + '" x2="' + (rightX + 5) + '" y2="' + (y - 12) + '" stroke="var(--accent)" stroke-width="1" stroke-dasharray="4,2"/>';
      }

      if (!seg) return;

      // Determine arrow color based on flags
      let marker = 'tcp-arrow';
      let strokeColor = 'var(--text)';
      let dash = '';
      if (seg.flags.SYN && seg.flags.ACK) {
        marker = 'tcp-arrow';
        strokeColor = 'var(--ok)';
      } else if (seg.flags.SYN) {
        marker = 'tcp-arrow';
        strokeColor = 'var(--accent)';
      } else if (seg.flags.FIN && seg.flags.ACK) {
        marker = 'tcp-arrow-fin';
        strokeColor = 'var(--warn)';
      } else if (seg.flags.FIN) {
        marker = 'tcp-arrow-fin';
        strokeColor = 'var(--warn)';
      } else if (seg.flags.ACK && !seg.flags.SYN && !seg.flags.FIN) {
        marker = 'tcp-arrow-ack';
        strokeColor = 'var(--info)';
        dash = 'stroke-dasharray="5,5"';
      } else if (seg.flags.PSH) {
        marker = 'tcp-arrow';
        strokeColor = 'var(--info)';
      }

      // Arrow line
      const arrowY = y + 10;
      svg += '<line class="sim-tcp-arrow" x1="' + fromX + '" y1="' + arrowY + '" x2="' + toX + '" y2="' + arrowY + '" stroke="' + strokeColor + '" stroke-width="2" ' + dash + ' marker-end="url(#' + marker + ')"/>';

      // Label above arrow
      const labelX = centerX;
      const labelY = arrowY - 8;
      let labelText = seg.label;
      if (seg.flags.SYN && !seg.flags.ACK) labelText = 'SYN seq=' + seg.seq;
      else if (seg.flags.SYN && seg.flags.ACK) labelText = 'SYN+ACK seq=' + seg.seq + ' ack=' + seg.ack;
      else if (seg.flags.ACK && !seg.flags.SYN && !seg.flags.FIN && !seg.flags.PSH) labelText = 'ACK ack=' + seg.ack;
      else if (seg.flags.FIN && seg.flags.ACK) labelText = 'FIN+ACK seq=' + seg.seq + ' ack=' + seg.ack;
      else if (seg.flags.FIN) labelText = 'FIN seq=' + seg.seq + ' ack=' + seg.ack;
      else if (seg.flags.PSH) labelText = 'PSH+ACK seq=' + seg.seq + ' ack=' + seg.ack + ' len=' + seg.dataLen;

      svg += '<text x="' + labelX + '" y="' + labelY + '" font-size="11" fill="' + strokeColor + '" text-anchor="middle" font-family="var(--mono)" font-weight="600">' + App.esc(labelText) + '</text>';

      // Step number
      svg += '<text x="' + (centerX - 180) + '" y="' + (arrowY + 4) + '" font-size="9" fill="var(--muted)" text-anchor="end" font-family="var(--mono)">' + (s.step + 1) + '. ' + App.esc(s.action) + '</text>';
      svg += '<text x="' + (centerX + 180) + '" y="' + (arrowY + 4) + '" font-size="9" fill="var(--muted)" text-anchor="start" font-family="var(--mono)">' + App.esc(s.note) + '</text>';

      // Highlight current step during playback
      if (state.playing && idx === state.currentStep) {
        svg += '<rect x="' + (centerX - 200) + '" y="' + (arrowY - 20) + '" width="400" height="40" fill="var(--accent)" opacity="0.08" rx="4"/>';
      }
    });

    svg += '</svg>';
    return svg;
  }

  function renderStatePanel(state, endpoint) {
    if (!state.steps.length) return '<div class="sim-state-empty">—</div>';

    const stepsToShow = state.playing ? state.currentStep + 1 : state.steps.length;
    const lastStep = state.steps[stepsToShow - 1];
    const epState = endpoint === 'client' ? lastStep.clientState : lastStep.serverState;

    if (!epState) return '<div class="sim-state-empty">—</div>';

    return '<table class="sim-state-table">' +
      '<tr><td>' + t('sim.tcp.state') + '</td><td><strong class="sim-state-value">' + App.esc(epState.state) + '</strong></td></tr>' +
      '<tr><td>ISS / IRS</td><td><code class="sim-state-value">' + epState.iss + ' / ' + epState.irs + '</code></td></tr>' +
      '<tr><td>' + t('sim.tcp.sndUna') + '</td><td><code class="sim-state-value">' + epState.sndUna + '</code></td></tr>' +
      '<tr><td>' + t('sim.tcp.sndNxt') + '</td><td><code class="sim-state-value">' + epState.sndNxt + '</code></td></tr>' +
      '<tr><td>' + t('sim.tcp.rcvNxt') + '</td><td><code class="sim-state-value">' + epState.rcvNxt + '</code></td></tr>' +
    '</table>';
  }

  function renderShortStats(state) {
    if (!state.shortResult) return '';
    const r = state.shortResult;
    const total = r.connections.length;
    const successful = r.connections.filter(c => c.success).length;
    const failed = total - successful;
    return '<div class="sim-stat-row">' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.tcp.totalConnections') + '</span><span class="sim-stat-value">' + total + '</span></div>' +
      '<div class="sim-stat-box ok"><span class="sim-stat-label">' + t('sim.tcp.successful') + '</span><span class="sim-stat-value">' + successful + '</span></div>' +
      '<div class="sim-stat-box bad"><span class="sim-stat-label">' + t('sim.tcp.failed') + '</span><span class="sim-stat-value">' + failed + '</span></div>' +
      '<div class="sim-stat-box warn"><span class="sim-stat-label">' + t('sim.tcp.maxTimeWait') + '</span><span class="sim-stat-value">' + r.maxTimeWait + '</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.tcp.ephemeralRange') + '</span><span class="sim-stat-value">' + r.ephemeralPorts + ' ports</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.tcp.timeWaitDuration') + '</span><span class="sim-stat-value">' + r.mslSeconds + 's × 2 = ' + (r.mslSeconds * 2) + 's</span></div>' +
    '</div>';
  }

  function renderShortChartSVG(state) {
    if (!state.shortResult) return '<div class="sim-chart-empty">—</div>';

    const stepsToShow = state.playing ? state.currentStep + 1 : state.shortResult.connections.length;
    const visibleConns = state.shortResult.connections.slice(0, stepsToShow);

    const width = 600;
    const barHeight = 24;
    const padding = 40;
    const maxTimeWait = Math.max(1, state.shortResult.maxTimeWait);
    const chartHeight = padding + visibleConns.length * barHeight + 40;

    let svg = '<svg class="sim-tcp-short-svg" viewBox="0 0 ' + width + ' ' + chartHeight + '" preserveAspectRatio="none">';
    svg += '<text x="' + (width / 2) + '" y="20" font-size="12" fill="var(--text)" text-anchor="middle" font-weight="600">TIME_WAIT count per connection</text>';

    visibleConns.forEach((c, i) => {
      const y = padding + i * barHeight;
      const tw = c.success ? (c.timeWaitCount || 0) : maxTimeWait;
      const barWidth = (tw / maxTimeWait) * (width - 100);
      const color = c.success ? (tw > maxTimeWait * 0.7 ? 'var(--warn)' : 'var(--ok)') : 'var(--bad)';
      svg += '<rect x="50" y="' + y + '" width="' + barWidth + '" height="' + (barHeight - 4) + '" fill="' + color + '" opacity="0.8" rx="2"/>';
      svg += '<text x="45" y="' + (y + barHeight / 2 + 4) + '" font-size="10" fill="var(--muted)" text-anchor="end" font-family="var(--mono)">#' + (c.index + 1) + '</text>';
      if (c.success) {
        svg += '<text x="' + (50 + barWidth + 5) + '" y="' + (y + barHeight / 2 + 4) + '" font-size="10" fill="var(--text)" text-anchor="start" font-family="var(--mono)">TW=' + tw + ' port=' + c.port + '</text>';
      } else {
        svg += '<text x="' + (50 + barWidth + 5) + '" y="' + (y + barHeight / 2 + 4) + '" font-size="10" fill="var(--bad)" text-anchor="start" font-weight="600">PORT EXHAUSTED</text>';
      }
    });

    svg += '</svg>';
    return svg;
  }

  function renderPooledStats(state) {
    if (!state.pooledResult) return '';
    const r = state.pooledResult;
    const total = r.connections.length;
    const uniqueConns = new Set(r.connections.map(c => c.connectionId)).size;
    const reused = r.connections.filter(c => c.reused).length;
    return '<div class="sim-stat-row">' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.tcp.totalConnections') + ' (requests)</span><span class="sim-stat-value">' + total + '</span></div>' +
      '<div class="sim-stat-box ok"><span class="sim-stat-label">Unique TCP connections</span><span class="sim-stat-value">' + uniqueConns + '</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">Reused connections</span><span class="sim-stat-value">' + reused + '</span></div>' +
      '<div class="sim-stat-box ok"><span class="sim-stat-label">TIME_WAIT count</span><span class="sim-stat-value">0 (keep-alive)</span></div>' +
    '</div>';
  }

  function renderPooledChartSVG(state) {
    if (!state.pooledResult) return '<div class="sim-chart-empty">—</div>';

    const stepsToShow = state.playing ? state.currentStep + 1 : state.pooledResult.connections.length;
    const visibleConns = state.pooledResult.connections.slice(0, stepsToShow);

    const width = 600;
    const barHeight = 28;
    const padding = 40;
    const chartHeight = padding + visibleConns.length * barHeight + 40;

    let svg = '<svg class="sim-tcp-pooled-svg" viewBox="0 0 ' + width + ' ' + chartHeight + '" preserveAspectRatio="none">';
    svg += '<text x="' + (width / 2) + '" y="20" font-size="12" fill="var(--text)" text-anchor="middle" font-weight="600">Connection pool reuse (no TIME_WAIT accumulation)</text>';

    visibleConns.forEach((c, i) => {
      const y = padding + i * barHeight;
      const color = c.reused ? 'var(--ok)' : 'var(--accent)';
      svg += '<rect x="50" y="' + y + '" width="400" height="' + (barHeight - 4) + '" fill="' + color + '" opacity="0.3" rx="2" stroke="' + color + '"/>';
      svg += '<text x="45" y="' + (y + barHeight / 2 + 4) + '" font-size="10" fill="var(--muted)" text-anchor="end" font-family="var(--mono)">Req #' + (c.requestIndex + 1) + '</text>';
      svg += '<text x="60" y="' + (y + barHeight / 2 + 4) + '" font-size="10" fill="var(--text)" text-anchor="start" font-family="var(--mono)">' + (c.reused ? '♻ Reused conn #' + c.connectionId + ' (port ' + c.port + ')' : '🔌 New conn #' + c.connectionId + ' (port ' + c.port + ')') + '</text>';
    });

    svg += '</svg>';
    return svg;
  }

  function bindTcpEvents(root, state) {
    root.querySelector('#simMode').addEventListener('change', e => {
      state.mode = e.target.value;
      recompute();
      render();
    });

    if (state.mode === 'single') {
      root.querySelector('#simClientIsn')?.addEventListener('change', e => {
        state.clientIsn = parseInt(e.target.value, 10) || 0;
        recompute();
        render();
      });
      root.querySelector('#simServerIsn')?.addEventListener('change', e => {
        state.serverIsn = parseInt(e.target.value, 10) || 0;
        recompute();
        render();
      });
      root.querySelector('#simDataBytes')?.addEventListener('change', e => {
        state.dataBytes = parseInt(e.target.value, 10) || 0;
        recompute();
        render();
      });
    } else if (state.mode === 'short') {
      root.querySelector('#simConnections')?.addEventListener('change', e => {
        state.connections = parseInt(e.target.value, 10) || 1;
        recompute();
        render();
      });
      root.querySelector('#simInterval')?.addEventListener('change', e => {
        state.intervalMs = parseInt(e.target.value, 10) || 10;
        recompute();
        render();
      });
      root.querySelector('#simMsl')?.addEventListener('change', e => {
        state.msl = parseInt(e.target.value, 10) || 30;
        recompute();
        render();
      });
    } else if (state.mode === 'pooled') {
      root.querySelector('#simConnections')?.addEventListener('change', e => {
        state.connections = parseInt(e.target.value, 10) || 1;
        recompute();
        render();
      });
      root.querySelector('#simPoolSize')?.addEventListener('change', e => {
        state.poolSize = parseInt(e.target.value, 10) || 1;
        recompute();
        render();
      });
    }

    root.querySelector('#simSpeed')?.addEventListener('input', e => {
      state.speed = parseInt(e.target.value, 10);
      root.querySelector('.sim-speed-value').textContent = state.speed + 'x';
    });

    root.querySelector('#simPlay')?.addEventListener('click', () => togglePlay(state, root));
    root.querySelector('#simStep')?.addEventListener('click', () => step(state, root));
    root.querySelector('#simReset')?.addEventListener('click', () => reset(state, root));

    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(state, root); }
      else if (e.code === 'ArrowRight') { step(state, root); }
      else if (e.code === 'KeyR') { reset(state, root); }
    });
  }

  function togglePlay(state, root) {
    state.playing = !state.playing;
    const btn = root.querySelector('#simPlay');
    if (btn) btn.textContent = state.playing ? App.t('sim.controls.pause') : App.t('sim.controls.play');
    if (state.playing) startAnimation(state, root);
    else stopAnimation();
  }

  function step(state, root) {
    let maxSteps = 0;
    if (state.mode === 'single') maxSteps = state.steps.length;
    else if (state.mode === 'short') maxSteps = state.connections;
    else if (state.mode === 'pooled') maxSteps = state.connections;

    if (state.currentStep < maxSteps) {
      state.currentStep++;
      const seqWrap = root.querySelector('#simSequenceWrap');
      const shortChart = root.querySelector('#simShortChartWrap');
      const pooledChart = root.querySelector('#simPooledChartWrap');
      const progressBar = root.querySelector('.sim-progress-bar i');

      if (state.mode === 'single' && seqWrap) seqWrap.innerHTML = renderSequenceSVG(state);
      else if (state.mode === 'short' && shortChart) shortChart.innerHTML = renderShortChartSVG(state);
      else if (state.mode === 'pooled' && pooledChart) pooledChart.innerHTML = renderPooledChartSVG(state);

      if (progressBar) progressBar.style.width = ((state.currentStep / maxSteps) * 100) + '%';
    }
  }

  function reset(state, root) {
    stopAnimation();
    state.playing = false;
    state.currentStep = 0;
    render();
  }

  function startAnimation(state, root) {
    stopAnimation();
    const interval = 1000 / state.speed;
    animationTimer = setInterval(() => {
      let maxSteps = 0;
      if (state.mode === 'single') maxSteps = state.steps.length;
      else if (state.mode === 'short') maxSteps = state.connections;
      else if (state.mode === 'pooled') maxSteps = state.connections;

      if (state.currentStep >= maxSteps) {
        stopAnimation();
        state.playing = false;
        const btn = root.querySelector('#simPlay');
        if (btn) btn.textContent = App.t('sim.controls.play');
        return;
      }
      state.currentStep++;
      const seqWrap = root.querySelector('#simSequenceWrap');
      const shortChart = root.querySelector('#simShortChartWrap');
      const pooledChart = root.querySelector('#simPooledChartWrap');
      const progressBar = root.querySelector('.sim-progress-bar i');

      if (state.mode === 'single' && seqWrap) seqWrap.innerHTML = renderSequenceSVG(state);
      else if (state.mode === 'short' && shortChart) shortChart.innerHTML = renderShortChartSVG(state);
      else if (state.mode === 'pooled' && pooledChart) pooledChart.innerHTML = renderPooledChartSVG(state);

      if (progressBar) progressBar.style.width = ((state.currentStep / maxSteps) * 100) + '%';
    }, interval);
  }

  function stopAnimation() {
    if (animationTimer) { clearInterval(animationTimer); animationTimer = null; }
    if (animationId) { cancelAnimationFrame(animationId); animationId = null; }
  }

  const cleanup = () => {
    stopAnimation();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  recompute();
  render();
  return cleanup;
}

// ============================================================
// GC / GENERATIONAL HEAP MOUNT
// Logic thuần nằm trong SimCore (gcAllocate/gcMinor/gcFull/gcSnapshot);
// mount này chỉ lái UI, vẽ SVG và ghi nhật ký.
// ============================================================
const GC_RELATED = ['jvm-001', 'jvm-002', 'jvm-004', 'jvm-005', 'jvm-021', 'jvm-039', 'jvm-046', 'jvm-072'];

function mountGc(root) {
  const t = App.t.bind(App);
  const state = {
    edenSize: 256,
    survivorSize: 128,
    oldSize: 512,
    tenuringThreshold: 15,
    scenario: 'leak',
    kind: 'long',
    size: 16,
    sim: null,
    steps: [],
    playing: false,
    speed: 4,
    autoTick: 0,
    timer: null,
  };

  function newSim() {
    return SimCore.createGcState({
      edenSize: state.edenSize,
      survivorSize: state.survivorSize,
      oldSize: state.oldSize,
      tenuringThreshold: state.tenuringThreshold,
    });
  }

  function snap() { return SimCore.gcSnapshot(state.sim); }

  function sumList(list) {
    let total = 0;
    for (const o of list) total += o.size;
    return total;
  }

  function maxAgeOf(list) {
    let max = 0;
    for (const o of list) if (o.age > max) max = o.age;
    return max;
  }

  function allObjects() {
    return state.sim.eden.concat(state.sim.survivorA, state.sim.survivorB, state.sim.old);
  }

  function pushStep(action, detail, pauseMs) {
    const s = snap();
    state.steps.push({
      action, detail,
      eden: s.edenUsed, survivor: s.survivorUsed, old: s.oldUsed,
      total: s.totalUsed, oom: s.oom, pauseMs: pauseMs || 0,
    });
    if (state.steps.length > 300) state.steps.shift();
  }

  function describeGc(ev) {
    if (!ev) return '';
    if (ev.oom) return 'Full GC OOM: live ' + (ev.liveMb || 0) + 'MB > Old ' + state.oldSize + 'MB';
    if (ev.deferred) return 'Minor GC không đủ chỗ → Full GC';
    if (ev.type === 'minor-gc') {
      return 'Minor GC: ' + (ev.copied ? ev.copied.length : 0) + ' copy, ' + (ev.promoted ? ev.promoted.length : 0) + ' promote, ' + ev.freed + ' rác · pause ' + ev.pauseMs + 'ms';
    }
    return 'Full GC: ' + (ev.copied ? ev.copied.length : 0) + ' object sống, ' + ev.freed + ' rác · pause ' + ev.pauseMs + 'ms';
  }

  function doAllocate(req) {
    if (state.sim.oom) return false;
    const beforeCount = state.sim.events.length;
    const before = snap();
    const r = SimCore.gcAllocate(state.sim, req);
    state.sim = r.state;
    const after = snap();
    const fresh = state.sim.events.slice(beforeCount);
    const alloc = fresh.find(e => e.type === 'allocate');
    if (!alloc) {
      const gc = fresh.find(e => e.type === 'full-gc' || e.type === 'minor-gc');
      pushStep('oom', describeGc(gc) || 'Không đủ heap để cấp phát', 0);
      return false;
    }
    const gcs = fresh.filter(e => e.type === 'minor-gc' || e.type === 'full-gc');
    let detail = (req.kind === 'large' ? 'Object lớn' : req.kind === 'long' ? 'Object dài hạn' : 'Object ngắn hạn')
      + ' ' + req.size + 'MB → ' + (alloc.region || 'Old') + ' (id ' + alloc.objectId + ')';
    if (gcs.length) detail += ' — ' + gcs.map(describeGc).join('; ');
    pushStep('allocate', detail, after.totalPauseMs - before.totalPauseMs);
    return true;
  }

  function doManualGC(kind) {
    if (state.sim.oom) return;
    const beforeCount = state.sim.events.length;
    const r = kind === 'full' ? SimCore.gcFull(state.sim) : SimCore.gcMinor(state.sim);
    state.sim = r.state;
    const fresh = state.sim.events.slice(beforeCount);
    const ev = fresh[fresh.length - 1] || r.event;
    if (ev.oom) { pushStep('oom', describeGc(ev), 0); return; }
    if (ev.deferred) { pushStep('minor-gc', t('sim.gc.deferred'), 0); return; }
    if (ev.noop) { pushStep(kind === 'full' ? 'full-gc' : 'minor-gc', 'Không có object để gom', 0); return; }
    pushStep(kind === 'full' ? 'full-gc' : 'minor-gc', describeGc(ev), ev.pauseMs || 0);
  }

  function resetSim() {
    stopTimer();
    state.playing = false;
    state.sim = newSim();
    state.steps = [];
    state.autoTick = 0;
    pushStep('init',
      'Heap mới: Eden ' + state.edenSize + ' / Survivor ' + state.survivorSize + ' / Old ' + state.oldSize + ' MB · tenuring ' + state.tenuringThreshold,
      0);
    render();
  }

  function autoTick() {
    let req;
    if (state.scenario === 'leak') {
      req = { size: state.size, kind: 'long' };
    } else if (state.scenario === 'large') {
      req = { size: state.size, kind: 'large' };
    } else {
      const mod = state.autoTick % 3;
      req = mod === 2 ? { size: 4, kind: 'long' } : { size: 1, kind: 'short' };
    }
    state.autoTick++;
    doAllocate(req);
    if (state.sim.oom) {
      stopTimer();
      state.playing = false;
    }
    render();
  }

  function startTimer() {
    stopTimer();
    state.timer = setInterval(() => autoTick(), Math.max(100, Math.round(1000 / state.speed)));
  }

  function stopTimer() {
    if (state.timer) { clearInterval(state.timer); state.timer = null; }
  }

  function togglePlay() {
    if (state.sim.oom) return;
    state.playing = !state.playing;
    if (state.playing) startTimer(); else stopTimer();
    render();
  }

  function renderHeapSVG() {
    const s = state.sim;
    const snapNow = snap();
    const W = 760, H = 430;
    const edenRatio = state.edenSize > 0 ? snapNow.edenUsed / state.edenSize : 0;
    const survRatio = state.survivorSize > 0 ? snapNow.survivorUsed / state.survivorSize : 0;
    const oldRatio = state.oldSize > 0 ? snapNow.oldUsed / state.oldSize : 0;
    const edenColor = snapNow.oom ? 'var(--bad)' : (edenRatio >= 0.98 ? 'var(--warn)' : 'var(--accent)');
    const survColor = 'var(--info)';
    const oldColor = snapNow.oom ? 'var(--bad)' : 'var(--warn)';

    function panel(x, y, w, h, name, used, capSize, note, footer, color) {
      const ratio = capSize > 0 ? Math.min(1, used / capSize) : 0;
      const barTop = y + 52;
      const barBottom = y + h - 40;
      const barH = Math.max(3, Math.round((barBottom - barTop) * ratio));
      return '<g class="gc-region">' +
        '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="8" fill="var(--surface-2)" stroke="var(--border)"/>' +
        '<rect x="' + (x + 6) + '" y="' + (barBottom - barH) + '" width="' + (w - 12) + '" height="' + barH + '" rx="5" fill="' + color + '" opacity="0.85"/>' +
        '<text x="' + (x + 12) + '" y="' + (y + 24) + '" font-size="14" font-weight="700" fill="var(--text)" font-family="var(--sans)">' + App.esc(name) + '</text>' +
        '<text x="' + (x + w - 12) + '" y="' + (y + 24) + '" font-size="12" fill="var(--muted)" text-anchor="end" font-family="var(--mono)">' + used + ' / ' + capSize + ' MB</text>' +
        '<text x="' + (x + 12) + '" y="' + (y + 44) + '" font-size="11" fill="var(--muted)" font-family="var(--sans)">' + App.esc(note) + '</text>' +
        '<text x="' + (x + 12) + '" y="' + (y + h - 16) + '" font-size="11" fill="var(--muted)" font-family="var(--sans)">' + App.esc(footer) + '</text>' +
        '</g>';
    }

    const edenMax = maxAgeOf(state.sim.eden);
    const survMax = Math.max(maxAgeOf(state.sim.survivorA), maxAgeOf(state.sim.survivorB));
    const oldMax = maxAgeOf(state.sim.old);
    const edenNote = snapNow.edenObjects === 0 ? t('sim.gc.free') : snapNow.edenObjects + ' ' + t('sim.gc.objects', { n: snapNow.edenObjects });
    const survNote = 'S0: ' + state.sim.survivorA.length + ' · S1: ' + state.sim.survivorB.length;
    const oldNote = snapNow.oldObjects === 0 ? t('sim.gc.free') : snapNow.oldObjects + ' ' + t('sim.gc.objects', { n: snapNow.oldObjects });

    let svg = '<svg class="sim-gc-heap-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + App.esc(t('sim.gc.heapTitle')) + '">';
    svg += panel(20, 60, 210, 250, t('sim.gc.edenLabel'), snapNow.edenUsed, state.edenSize, edenNote,
      snapNow.edenObjects === 0 ? '—' : t('sim.gc.maxAge', { age: edenMax }), edenColor);
    svg += panel(250, 60, 210, 250, t('sim.gc.survivorLabel'), snapNow.survivorUsed, state.survivorSize, survNote,
      snapNow.survivorUsed === 0 ? '—' : t('sim.gc.maxAge', { age: survMax }), survColor);
    svg += panel(480, 60, 260, 250, t('sim.gc.oldLabel'), snapNow.oldUsed, state.oldSize, oldNote,
      snapNow.oldObjects === 0 ? '—' : t('sim.gc.maxAge', { age: oldMax }), oldColor);

    svg += '<g font-size="12" fill="var(--muted)" font-family="var(--sans)">';
    svg += '<rect x="20" y="336" width="14" height="14" rx="3" fill="var(--accent)" opacity="0.85"/>';
    svg += '<text x="42" y="348">Eden (cấp phát tạm)</text>';
    svg += '<rect x="220" y="336" width="14" height="14" rx="3" fill="var(--info)" opacity="0.85"/>';
    svg += '<text x="242" y="348">Survivor (sống qua GC)</text>';
    svg += '<rect x="470" y="336" width="14" height="14" rx="3" fill="var(--warn)" opacity="0.85"/>';
    svg += '<text x="492" y="348">Old (lâu dài / đã promote)</text>';
    svg += '<text x="20" y="386">Mỗi vùng: used / capacity. Bar cao = dùng nhiều.</text>';
    if (snapNow.oom) {
      svg += '<text x="' + (W - 20) + '" y="348" font-size="15" font-weight="700" fill="var(--bad)" text-anchor="end">⚠ OOM</text>';
    }
    svg += '</g>';
    svg += '</svg>';
    return svg;
  }

  function renderChartSVG() {
    const steps = state.steps;
    if (steps.length < 2) return '<div class="sim-chart-empty">—</div>';
    const W = 760, H = 260, padL = 52, padR = 18, padT = 22, padB = 36;
    const cap = state.edenSize + state.survivorSize + state.oldSize;
    let maxY = cap;
    for (const s of steps) maxY = Math.max(maxY, s.total);
    maxY *= 1.12;

    const x = i => padL + (steps.length === 1 ? 0 : (i / (steps.length - 1)) * (W - padL - padR));
    const y = v => padT + (1 - v / maxY) * (H - padT - padB);
    const pts = key => steps.map((s, i) => x(i).toFixed(1) + ',' + y(s[key]).toFixed(1)).join(' ');

    let svg = '<svg class="sim-gc-chart-svg" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + App.esc(t('sim.gc.chartTitle')) + '">';
    for (let i = 0; i <= 4; i++) {
      const v = (maxY / 4) * i;
      const yy = y(v);
      svg += '<line x1="' + padL + '" y1="' + yy + '" x2="' + (W - padR) + '" y2="' + yy + '" stroke="var(--border)" stroke-width="1"/>';
      svg += '<text x="' + (padL - 8) + '" y="' + (yy + 4) + '" font-size="10" fill="var(--muted)" text-anchor="end" font-family="var(--mono)">' + Math.round(v) + '</text>';
    }
    svg += '<polygon points="' + padL + ',' + y(0) + ' ' + pts('total') + ' ' + (W - padR) + ',' + y(0) + '" fill="var(--accent)" opacity="0.10"/>';
    svg += '<polyline points="' + pts('total') + '" fill="none" stroke="var(--accent)" stroke-width="2"/>';
    svg += '<polyline points="' + pts('old') + '" fill="none" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="4,3"/>';
    steps.forEach((s, i) => {
      if (s.action === 'minor-gc' || s.action === 'full-gc' || s.action === 'oom') {
        svg += '<line x1="' + x(i) + '" y1="' + padT + '" x2="' + x(i) + '" y2="' + (H - padB) + '" stroke="var(--bad)" stroke-width="1" stroke-dasharray="3,3" opacity="0.55"/>';
      }
    });
    const idxs = [0, Math.floor((steps.length - 1) / 2), steps.length - 1];
    idxs.forEach(i => {
      svg += '<text x="' + x(i) + '" y="' + (H - 12) + '" font-size="10" fill="var(--muted)" text-anchor="middle" font-family="var(--mono)">' + (i + 1) + '</text>';
    });
    svg += '<text x="' + padL + '" y="' + (H - 12) + '" font-size="10" fill="var(--muted)">bước</text>';
    svg += '<line x1="' + (W - 240) + '" y1="12" x2="' + (W - 212) + '" y2="12" stroke="var(--accent)" stroke-width="2"/>';
    svg += '<text x="' + (W - 206) + '" y="15" font-size="10" fill="var(--muted)">Tổng heap</text>';
    svg += '<line x1="' + (W - 140) + '" y1="12" x2="' + (W - 112) + '" y2="12" stroke="var(--warn)" stroke-width="1.5" stroke-dasharray="4,3"/>';
    svg += '<text x="' + (W - 106) + '" y="15" font-size="10" fill="var(--muted)">Old</text>';
    svg += '<line x1="' + (W - 60) + '" y1="12" x2="' + (W - 32) + '" y2="12" stroke="var(--bad)" stroke-width="1" stroke-dasharray="3,3"/>';
    svg += '<text x="' + (W - 28) + '" y="15" font-size="10" fill="var(--muted)">GC</text>';
    svg += '</svg>';
    return svg;
  }

  function renderMetricBoxes(s) {
    return '<div class="sim-stat-row">' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.gc.total') + '</span><span class="sim-stat-value">' + s.totalUsed + ' / ' + (state.edenSize + state.survivorSize + state.oldSize) + ' MB</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.gc.pause') + '</span><span class="sim-stat-value">' + s.totalPauseMs + ' ms</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.gc.minorGcs') + '</span><span class="sim-stat-value">' + s.minorGcCalls + '</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.gc.fullGcs') + '</span><span class="sim-stat-value">' + s.fullGcCalls + '</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.gc.objectsTotal') + '</span><span class="sim-stat-value">' + (s.edenObjects + s.survivorObjects + s.oldObjects) + '</span></div>' +
      '<div class="sim-stat-box"><span class="sim-stat-label">' + t('sim.gc.maxAge', { age: Math.max(maxAgeOf(state.sim.eden), maxAgeOf(state.sim.survivorA), maxAgeOf(state.sim.survivorB), maxAgeOf(state.sim.old)) }) + '</span><span class="sim-stat-value">—</span></div>' +
    '</div>';
  }

  function renderLog() {
    if (!state.steps.length) return '<p class="small muted">' + t('sim.gc.emptyLog') + '</p>';
    const rows = state.steps.slice(-60).reverse().map((s, i) => {
      const cls = s.action === 'oom' ? 'bad' : (s.action === 'minor-gc' || s.action === 'full-gc' ? 'warn' : '');
      return '<tr>' +
        '<td class="gc-log-num">' + (state.steps.length - i) + '</td>' +
        '<td><span class="sim-action ' + cls + '">' + App.esc(s.action) + '</span></td>' +
        '<td>' + App.esc(s.detail) + '</td>' +
        '<td>' + s.eden + '</td><td>' + s.survivor + '</td><td>' + s.old + '</td>' +
        '<td>' + (s.pauseMs ? s.pauseMs + ' ms' : '—') + '</td>' +
      '</tr>';
    }).join('');
    return '<div class="sim-gc-log-wrap"><table class="sim-gc-log-table">' +
      '<thead><tr><th>' + t('sim.gc.step') + '</th><th>' + t('sim.gc.action') + '</th><th>' + t('sim.gc.detail') + '</th><th>' + t('sim.gc.edenCol') + '</th><th>' + t('sim.gc.survivorCol') + '</th><th>' + t('sim.gc.oldCol') + '</th><th>' + t('sim.gc.pauseMs') + '</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  function renderRecent() {
    const objs = allObjects();
    if (!objs.length) return '<p class="small muted">' + t('sim.gc.recentEmpty') + '</p>';
    const recent = objs.slice(-12).reverse().map(o =>
      '<tr><td>' + o.id + '</td><td>' + o.size + ' MB</td><td>' + o.age + '</td><td>' + App.esc(o.region) + '</td><td>' + (o.root ? '✓' : '—') + '</td></tr>'
    ).join('');
    return '<div class="sim-gc-recent-wrap"><table class="sim-gc-log-table">' +
      '<thead><tr><th>' + t('sim.gc.objId') + '</th><th>' + t('sim.gc.objSize') + '</th><th>' + t('sim.gc.objAge') + '</th><th>' + t('sim.gc.objRegion') + '</th><th>' + t('sim.gc.objRoot') + '</th></tr></thead>' +
      '<tbody>' + recent + '</tbody></table></div>';
  }

  function render() {
    const s = snap();
    const oom = s.oom;
    const scenarioOptions = [
      { id: 'leak', label: t('sim.gc.scenario.leak') },
      { id: 'churn', label: t('sim.gc.scenario.churn') },
      { id: 'large', label: t('sim.gc.scenario.large') },
    ];
    const kindOptions = [
      { id: 'short', label: t('sim.gc.kind.short') },
      { id: 'long', label: t('sim.gc.kind.long') },
      { id: 'large', label: t('sim.gc.kind.large') },
    ];

    root.innerHTML =
      '<div class="page-head sim-head">' +
        '<div><a class="link-btn" href="#/sim">' + t('sim.back') + '</a>' +
        '<h1>' + t('sim.gc.title') + '</h1></div>' +
      '</div>' +
      '<div class="sim-layout sim-gc-layout">' +
        '<section class="card sim-controls sim-gc-controls">' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.gc.scenario') + '</span>' +
            '<select class="select gc-scenario" id="gcScenario" aria-label="' + App.esc(t('sim.gc.scenario')) + '">' +
              scenarioOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.scenario ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('') +
            '</select></label>' +
            '<label><span>' + t('sim.gc.kind') + '</span>' +
            '<select class="select gc-kind" id="gcKind" aria-label="' + App.esc(t('sim.gc.kind')) + '">' +
              kindOptions.map(o => '<option value="' + o.id + '"' + (o.id === state.kind ? ' selected' : '') + '>' + App.esc(o.label) + '</option>').join('') +
            '</select></label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<label><span>' + t('sim.gc.size') + '</span>' +
            '<input type="range" class="input gc-size" id="gcSize" min="1" max="64" value="' + state.size + '" aria-label="' + App.esc(t('sim.gc.sizeAria')) + '">' +
            '<span class="gc-size-value">' + state.size + ' MB</span></label>' +
          '</div>' +
          '<div class="sim-control-row gc-sizes">' +
            '<label><span>' + t('sim.gc.eden') + '</span>' +
            '<input type="number" class="input gc-size-num" id="gcEden" min="32" max="1024" step="32" value="' + state.edenSize + '" aria-label="' + App.esc(t('sim.gc.eden')) + '"></label>' +
            '<label><span>' + t('sim.gc.survivor') + '</span>' +
            '<input type="number" class="input gc-size-num" id="gcSurvivor" min="32" max="1024" step="32" value="' + state.survivorSize + '" aria-label="' + App.esc(t('sim.gc.survivor')) + '"></label>' +
            '<label><span>' + t('sim.gc.old') + '</span>' +
            '<input type="number" class="input gc-size-num" id="gcOld" min="64" max="2048" step="64" value="' + state.oldSize + '" aria-label="' + App.esc(t('sim.gc.old')) + '"></label>' +
            '<label><span>' + t('sim.gc.tenuring') + '</span>' +
            '<input type="range" class="input gc-threshold" id="gcThreshold" min="1" max="15" value="' + state.tenuringThreshold + '" aria-label="' + App.esc(t('sim.gc.tenuringAria')) + '">' +
            '<span class="gc-threshold-value">' + state.tenuringThreshold + '</span></label>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<button type="button" class="btn primary gc-play" id="gcPlay"' + (oom ? ' disabled' : '') + '>' + (state.playing ? t('sim.gc.pause') : t('sim.gc.play')) + '</button>' +
            '<button type="button" class="btn gc-step" id="gcStep"' + (oom ? ' disabled' : '') + '>' + t('sim.gc.allocate') + '</button>' +
            '<button type="button" class="btn" id="gcMinor"' + (oom ? ' disabled' : '') + '>' + t('sim.gc.minor') + '</button>' +
            '<button type="button" class="btn" id="gcFull"' + (oom ? ' disabled' : '') + '>' + t('sim.gc.full') + '</button>' +
            '<button type="button" class="btn" id="gcReset">' + t('sim.gc.reset') + '</button>' +
          '</div>' +
          '<div class="sim-control-row">' +
            '<label class="gc-speed-wrap"><span>' + t('sim.gc.speed') + '</span>' +
            '<input type="range" class="input gc-speed" id="gcSpeed" min="1" max="10" value="' + state.speed + '" aria-label="' + App.esc(t('sim.gc.speedAria')) + '">' +
            '<span class="gc-speed-value">' + state.speed + 'x</span></label>' +
          '</div>' +
          '<p class="small muted gc-shortcuts">' + t('sim.gc.shortcuts') + '</p>' +
          (oom
            ? '<div class="gc-banner bad"><strong>' + t('sim.gc.oomTitle') + '</strong><br>' + t('sim.gc.oomMessage') + '<br><span class="small">' + t('sim.gc.autoOom') + '</span></div>'
            : '<div class="gc-banner ok"><strong>' + t('sim.gc.statusOk') + '</strong><br><span class="small">' + s.minorGcCalls + ' ' + t('sim.gc.minorGcs').toLowerCase() + ' · ' + s.fullGcCalls + ' ' + t('sim.gc.fullGcs').toLowerCase() + ' · pause ' + s.totalPauseMs + ' ms</span></div>') +
        '</section>' +
        '<section class="card sim-gc-heap">' +
          '<h3>' + t('sim.gc.heapTitle') + '</h3>' +
          '<div class="sim-gc-heap-wrap">' + renderHeapSVG() + '</div>' +
          '<div class="sim-gc-metrics">' + renderMetricBoxes(s) + '</div>' +
        '</section>' +
        '<section class="card sim-gc-chart">' +
          '<h3>' + t('sim.gc.chartTitle') + '</h3>' +
          '<p class="small muted">' + t('sim.gc.chartHint') + '</p>' +
          '<div class="sim-gc-chart-wrap">' + renderChartSVG() + '</div>' +
        '</section>' +
        '<section class="card sim-gc-log">' +
          '<h3>' + t('sim.gc.logTitle') + '</h3>' +
          renderLog() +
        '</section>' +
        '<section class="card sim-gc-recent">' +
          '<h3>' + t('sim.gc.recentTitle') + '</h3>' +
          renderRecent() +
        '</section>' +
      '</div>' +
      '<section class="card sim-gc-interview">' +
        '<h3>' + t('sim.gc.interviewTitle') + '</h3>' +
        '<ol class="gc-interview">' +
          '<li>' + t('sim.gc.interview1') + '</li>' +
          '<li>' + t('sim.gc.interview2') + '</li>' +
          '<li>' + t('sim.gc.interview3') + '</li>' +
          '<li>' + t('sim.gc.interview4') + '</li>' +
          '<li>' + t('sim.gc.interview5') + '</li>' +
        '</ol>' +
        '<p class="small muted">' + t('sim.gc.simplified') + '</p>' +
        renderRelated(root, GC_RELATED) +
      '</section>';

    if (state.playing) startTimer();
  }

  function initEvents(rootEl) {
    rootEl.addEventListener('click', e => {
      if (e.target.closest('#gcPlay')) { togglePlay(); return; }
      if (e.target.closest('#gcStep')) {
        if (!state.sim.oom) { doAllocate({ size: state.size, kind: state.kind }); render(); }
        return;
      }
      if (e.target.closest('#gcMinor')) {
        if (!state.sim.oom) { doManualGC('minor'); render(); }
        return;
      }
      if (e.target.closest('#gcFull')) {
        if (!state.sim.oom) { doManualGC('full'); render(); }
        return;
      }
      if (e.target.closest('#gcReset')) { resetSim(); return; }
    });

    rootEl.addEventListener('change', e => {
      const el = e.target;
      if (el.id === 'gcScenario') { state.scenario = el.value; resetSim(); }
      else if (el.id === 'gcKind') { state.kind = el.value; }
      else if (el.id === 'gcEden') {
        const v = parseInt(el.value, 10);
        if (Number.isFinite(v) && v > 0) { state.edenSize = v; resetSim(); }
      } else if (el.id === 'gcSurvivor') {
        const v = parseInt(el.value, 10);
        if (Number.isFinite(v) && v > 0) { state.survivorSize = v; resetSim(); }
      } else if (el.id === 'gcOld') {
        const v = parseInt(el.value, 10);
        if (Number.isFinite(v) && v > 0) { state.oldSize = v; resetSim(); }
      }
    });

    rootEl.addEventListener('input', e => {
      const el = e.target;
      if (el.id === 'gcSize') {
        state.size = parseInt(el.value, 10) || 1;
        const out = rootEl.querySelector('.gc-size-value');
        if (out) out.textContent = state.size + ' MB';
      } else if (el.id === 'gcThreshold') {
        state.tenuringThreshold = parseInt(el.value, 10) || 1;
        state.sim.tenuringThreshold = state.tenuringThreshold;
        const out = rootEl.querySelector('.gc-threshold-value');
        if (out) out.textContent = state.tenuringThreshold;
      } else if (el.id === 'gcSpeed') {
        state.speed = parseInt(el.value, 10) || 1;
        const out = rootEl.querySelector('.gc-speed-value');
        if (out) out.textContent = state.speed + 'x';
      }
    });

    keyCleanup = App.onKey(e => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
      if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
      else if (e.code === 'ArrowRight') { if (!state.sim.oom) { doAllocate({ size: state.size, kind: state.kind }); render(); } }
      else if (e.code === 'KeyR') { resetSim(); }
    });
  }

  const cleanup = () => {
    stopTimer();
    if (keyCleanup) { keyCleanup(); keyCleanup = null; }
  };

  resetSim();
  initEvents(root);
  return cleanup;
}

// ============================================================
// VIEW REGISTRATION
// ============================================================
App.registerView('sim', {
  title: 'Mô phỏng OS',
  render(root, params) {
    const simId = params[0];
    if (!simId) {
      renderList(root);
      return () => {};
    }

    const sim = SIMS.find(s => s.id === simId);
    if (!sim) {
      root.innerHTML = '<div class="empty"><h2>' + App.t('sim.notFoundTitle') + '</h2><p>' + App.t('sim.notFoundHint', {id: App.esc(simId)}) + '</p><p><a class="btn" href="#/sim">' + App.t('sim.back') + '</a></p></div>';
      return () => {};
    }

    root.innerHTML = '<div class="sim-mount" id="simMount"></div>';
    const mountEl = root.querySelector('#simMount');
    const cleanup = sim.mount(mountEl);
    return cleanup;
  },
});
})();