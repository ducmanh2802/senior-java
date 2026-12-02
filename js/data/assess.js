/*
 * Placement test config for #/assess (T3052). CONFIG ONLY: the test is built from existing quiz items
 * (window.QUIZ), no new questions live here. Checked by scripts/check-assess.js. How scoring and plan
 * generation work: docs/ASSESS.md.
 *
 * areas[]: one skill area of the test.
 *   id        unique key (stored in App.store.data.assess history, do not rename)
 *   name/en   label vi / en
 *   topics    topic ids (js/data/topics.js) whose quiz items feed this area, round-robin in this order
 *   fallback  neighbour topic ids used only when `topics` has fewer than `count` items
 *   count     questions asked for this area (2–4)
 *   weight    weight in the overall score (default 1)
 * Stage → area: a PATH stage belongs to the areas whose `topics` contain one of its quizTopics.
 */
window.ASSESS = {
  version: 1,
  minutes: 20,               // suggested duration; the timer is shown but never stops the test
  maxMultiPerArea: 1,        // at most this many "(Chọn N)" items per area: keeps the test fast
  // Quiz items may carry level mid|senior|lead (AGENTS.md section 4). When an area's pool has tagged items, its
  // slots ask for these levels in order (count 3 → 1 mid + 1 senior + 1 lead); a slot with no item of that level
  // is filled by any remaining item (untagged first come first). No tagged items → selection exactly as before.
  levelMix: ['mid', 'senior', 'lead', 'senior', 'mid', 'senior'],
  levelWeight: { mid: 1, senior: 1.5, lead: 2 },   // credit weight in the area score; untagged items weigh 1
  areas: [
    { id: 'core', name: 'Java core & Modern Java', en: 'Core & modern Java', icon: '☕', topics: ['core', 'modern'], fallback: ['primer'], count: 3 },
    { id: 'collections', name: 'Collections', en: 'Collections', icon: '🗂️', topics: ['collections'], fallback: ['core'], count: 3 },
    { id: 'concurrency', name: 'Concurrency', en: 'Concurrency', icon: '🧵', topics: ['concurrency'], fallback: ['jvm'], count: 3 },
    { id: 'jvm', name: 'JVM & GC', en: 'JVM & GC', icon: '⚙️', topics: ['jvm'], fallback: ['concurrency'], count: 2 },
    { id: 'spring', name: 'Spring & Spring Boot', en: 'Spring & Spring Boot', icon: '🌱', topics: ['spring'], fallback: ['jpa'], count: 3 },
    { id: 'data', name: 'JPA & Database', en: 'JPA & databases', icon: '🗄️', topics: ['jpa', 'db'], fallback: ['sql'], count: 3 },
    { id: 'sql', name: 'SQL thực hành', en: 'Hands-on SQL', icon: '🧮', topics: ['sql'], fallback: ['db'], count: 2 },
    { id: 'api', name: 'REST API & Bảo mật', en: 'REST API & security', icon: '🔌', topics: ['api', 'security'], fallback: ['microservices'], count: 3 },
    { id: 'arch', name: 'Microservices & System Design', en: 'Microservices & system design', icon: '🏗️', topics: ['microservices', 'design', 'architecture'], fallback: ['scenario'], count: 3, weight: 1.2 },
    { id: 'cloud', name: 'DevOps & Cloud', en: 'DevOps & cloud', icon: '☁️', topics: ['devops', 'aws'], fallback: ['testing'], count: 3 },
  ],
  // Overall score = weighted mean of area scores (0–100). Level estimate (checked in this order):
  //   lead   : overall >= levels.lead   AND area 'arch' >= levels.leadArch
  //            AND (lead-tagged items answered >= levels.leadItems %, checked only when >= levels.minLevelItems were asked)
  //   senior : overall >= levels.senior AND (senior-tagged items >= levels.seniorItems %, same minimum)
  //   mid    : otherwise
  levels: { senior: 58, lead: 78, leadArch: 70, seniorItems: 50, leadItems: 50, minLevelItems: 3 },
  strongAt: 75,              // area >= strongAt  → "điểm mạnh"
  weakBelow: 50,             // area <  weakBelow → "cần cải thiện"
  plan: {
    reviewAt: 80,            // stage score >= reviewAt → review only (key questions + quiz, no lessons)
    skipAt: 90,              // stage score >= skipAt and not in company focus → skipped
    untestedScore: 50,       // stage whose topics the test does not cover: treated as this score
    companyBoost: 1,         // focus weight = 1 + companyBoost when the company focuses on the area/stage
    lessonMinutes: 25,       // lesson without `minutes`
    questionMinutes: 12,     // per key question (read model answer + self-check)
    quizMinutes: 20,         // one quiz session per stage
    optionalStages: ['path-15'],                 // only scheduled when the company focuses on their topics
    seniorPhase: 'Senior',                       // target 'mid': stages of this phase only when in company focus
    defaults: { years: 3, current: 'mid', target: 'senior', hours: 8, weeks: 16 },
    bounds: { years: [0, 40], hours: [1, 40], weeks: [2, 52] },
  },
};
