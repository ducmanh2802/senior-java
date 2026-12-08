#!/usr/bin/env node
/*
 * Shortlist freelance gigs for part (C) of the daily job digest (docs/DIGEST-ROUTINE.md, docs/JOBS-DIGEST.md §5).
 * Uses the sites' PUBLIC JSON APIs (no login, no HTML scraping):
 *   - Freelancer.com  GET /api/projects/0.1/projects/active/  (full description, budget, skills, submit time)
 *   - Remote OK       GET https://remoteok.com/api            (contract / freelance tagged jobs only; terms: link back + name the source)
 * Two buckets: 'java' (Java / Spring / Kotlin backend) and 'ai' (AI agent, LLM integration, RAG, MCP, Claude/OpenAI API).
 * Keeps gigs posted in the last N days, drops Android-only and tiny budgets, prints a summary and writes
 * logs/freelance-candidates.json ({generated, days, candidates: [...]}). The `description` is the original posting
 * text from the site's API, so the editor can summarize it even when the HTML page will not open for their fetch tool.
 *   node scripts/freelance-candidates.js [days=7] [--top=30]
 */
'use strict';
const fs = require('fs');
const path = require('path');

const args = process.argv.slice(2);
const days = Math.max(1, Math.min(30, Number(args.find(a => /^\d+$/.test(a))) || 7));
const topArg = args.find(a => a.startsWith('--top='));
const TOP = Math.max(1, Math.min(100, Number(topArg && topArg.slice(6)) || 30));
const since = Date.now() - days * 86400000;
const UA = { 'User-Agent': 'Mozilla/5.0 (senior-java-prep digest)', Accept: 'application/json' };

const QUERIES = {
  java: ['java spring boot', 'java backend', 'spring boot microservices', 'kotlin backend', 'java api developer'],
  ai: ['ai agent', 'llm integration', 'rag chatbot', 'claude api', 'openai api integration', 'mcp server'],
};
const RE = {
  java: /\b(java|spring|spring boot|kotlin|hibernate|jpa|quarkus|micronaut)\b/i,
  ai: /\b(ai agents?|llm|large language model|rag|retrieval[- ]augmented|langchain|langgraph|openai|claude|anthropic|gpt-?\d|mcp|vector (db|database)|embeddings?)\b/i,
};
const MOBILE_ONLY = /\b(android|ios|iphone|flutter|react native|mobile app)\b/i;

async function getJson(url) {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(res.status + ' ' + url);
  return res.json();
}

const clip = (s, n) => { s = String(s || '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };

async function freelancer(bucket, q) {
  const url = 'https://www.freelancer.com/api/projects/0.1/projects/active/?limit=25&full_description=true&job_details=true&query=' + encodeURIComponent(q);
  const j = await getJson(url);
  return ((j.result && j.result.projects) || []).map(p => {
    const cur = p.currency || {};
    const rate = Number(cur.exchange_rate) || 0;   // to USD
    const b = p.budget || {};
    const unit = p.type === 'hourly' ? '/giờ' : ' (fixed)';
    const amount = b.maximum ? (b.minimum || 0) + '–' + b.maximum : (b.minimum || '?');
    const skills = (p.jobs || []).map(x => x.name).filter(Boolean);
    return {
      bucket, source: 'Freelancer.com',
      title: clip(p.title, 160),
      url: 'https://www.freelancer.com/projects/' + p.seo_url,
      type: p.type || '',
      budget: (cur.sign || '') + amount + ' ' + (cur.code || '') + unit,
      max_usd: rate && b.maximum ? Math.round(b.maximum * rate) : null,
      posted: p.time_submitted ? new Date(p.time_submitted * 1000).toISOString().slice(0, 10) : '',
      ts: (p.time_submitted || 0) * 1000,
      bids: p.bid_stats ? p.bid_stats.bid_count : null,
      skills: skills.slice(0, 10),
      description: clip(p.description, 1500),
    };
  });
}

async function remoteok() {
  const j = await getJson('https://remoteok.com/api');
  return j.slice(1).filter(x => /contract|freelance/i.test((x.tags || []).join(' ') + ' ' + (x.position || ''))).map(x => {
    const text = (x.position || '') + ' ' + (x.tags || []).join(' ') + ' ' + (x.description || '');
    return {
      bucket: RE.java.test(text) ? 'java' : RE.ai.test(text) ? 'ai' : '',
      source: 'Remote OK', title: clip(x.position, 160), company: x.company || '', url: x.url,
      type: 'contract', budget: x.salary_min ? '$' + x.salary_min + (x.salary_max ? '–' + x.salary_max : '') + ' /năm' : '',
      max_usd: null, posted: (x.date || '').slice(0, 10), ts: Date.parse(x.date) || 0, bids: null,
      skills: (x.tags || []).slice(0, 10), description: clip(String(x.description || '').replace(/<[^>]+>/g, ' '), 1500),
    };
  }).filter(c => c.bucket);
}

(async () => {
  const errors = [];
  const jobs = [];
  for (const bucket of Object.keys(QUERIES)) {
    for (const q of QUERIES[bucket]) {
      try { jobs.push(...await freelancer(bucket, q)); } catch (e) { errors.push('freelancer "' + q + '": ' + e.message); }
    }
  }
  try { jobs.push(...await remoteok()); } catch (e) { errors.push('remoteok: ' + e.message); }

  const seen = new Set();
  const candidates = jobs.filter(c => {
    if (!c.url || seen.has(c.url)) return false;
    seen.add(c.url);
    const text = c.title + ' ' + c.skills.join(' ') + ' ' + c.description;
    if (!RE[c.bucket].test(text)) return false;                                   // query matched on something unrelated
    if (MOBILE_ONLY.test(c.title + ' ' + c.skills.join(' ')) && !RE.java.test(c.title) && c.bucket === 'java') return false;
    if (c.ts && c.ts < since) return false;
    if (c.max_usd != null && c.max_usd < (c.type === 'hourly' ? 10 : 100)) return false;   // tiny budgets: not worth showing
    if (c.description.length < 120) return false;                                 // too vague to summarize honestly
    return true;
  }).sort((a, b) => (b.max_usd || 0) - (a.max_usd || 0) || b.ts - a.ts).slice(0, TOP)
    .map(({ ts, ...c }) => c);

  const out = { generated: new Date().toISOString(), days, errors, candidates };
  const dir = path.join(__dirname, '..', 'logs');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'freelance-candidates.json'), JSON.stringify(out, null, 2) + '\n');
  const by = b => candidates.filter(c => c.bucket === b).length;
  console.log(`${candidates.length} ứng viên (java ${by('java')}, ai ${by('ai')}) trong ${days} ngày → logs/freelance-candidates.json` +
    (errors.length ? '\nLỗi: ' + errors.join('; ') : ''));
  for (const c of candidates.slice(0, 12)) console.log(`- [${c.bucket}] ${c.title} | ${c.budget} | ${c.posted} | ${c.source}`);
})();
