#!/usr/bin/env node
// search-console — pull what people search to reach openaudiovisual.com (Google Search Console, plus GA4 landing pages)
// and rank the site's pages by it. This is the input of the page standard's upgrade queue (docs/page-standard.md §6).
//
//   node tools/search-console.mjs                    # pull 90 and 28 days, write the raw JSON and the ranking
//   node tools/search-console.mjs --out <dir>        # where the raw data goes (default ~/.cache/openaudiovisual/search-console/<day>)
//   node tools/search-console.mjs --rank <dir>       # rank a pull already on disk again (no network)
//
// Credentials: the JSON key of a Google service account that is a user of the Search Console property (and, for the GA4
// part, a viewer of the GA4 property). Its path in OAV_GOOGLE_KEY (or GOOGLE_APPLICATION_CREDENTIALS); the GA4 property id in
// OAV_GA4_PROPERTY (no id → no GA4 part). Nothing about the account lives in this public repository.
// No dependencies: the OAuth token is a JWT signed with node:crypto, the APIs are plain fetch.
//
// The raw data stays out of the repository on purpose: the repository is the website, and query lists and traffic counts
// are not something the site publishes. What the repository keeps is the ranking order (docs/page-standard.md §6).
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { isMain } from './site/is-main.mjs';

const SITE = process.env.OAV_SC_SITE || 'sc-domain:openaudiovisual.com';
const GA4 = process.env.OAV_GA4_PROPERTY || '';
const KEY_PATH = process.env.OAV_GOOGLE_KEY || process.env.GOOGLE_APPLICATION_CREDENTIALS || '';
const ORIGIN = 'https://openaudiovisual.com';

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const day = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return d.toLocaleDateString('sv-SE'); };

async function token() {
  if (!KEY_PATH) throw new Error('set OAV_GOOGLE_KEY to the path of a service-account JSON key (see the head of this file)');
  const key = JSON.parse(fs.readFileSync(KEY_PATH, 'utf8'));
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({
    iss: key.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/webmasters.readonly https://www.googleapis.com/auth/analytics.readonly',
  })}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(body), key.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${sig}` }),
  });
  const j = await r.json();
  if (!j.access_token) throw new Error(`token: ${JSON.stringify(j)}`);
  return { token: j.access_token, email: key.client_email };
}

async function post(url, tok, body) {
  const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!r.ok) { const e = new Error(`${r.status} ${j.error?.message || JSON.stringify(j)}`); e.status = r.status; throw e; }
  return j;
}

// Search Analytics pages at 25 000 rows; page×query for a small site fits in one or two.
async function sc(tok, startDate, endDate, dimensions) {
  const url = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`;
  const rows = [];
  for (let startRow = 0; ; startRow += 25000) {
    const j = await post(url, tok, { startDate, endDate, dimensions, rowLimit: 25000, startRow, dataState: 'final' });
    rows.push(...(j.rows || []));
    if (!j.rows || j.rows.length < 25000) break;
  }
  return { startDate, endDate, dimensions, rows };
}

async function ga(tok, startDate, endDate, body) {
  const j = await post(`https://analyticsdata.googleapis.com/v1beta/properties/${GA4}:runReport`, tok, { dateRanges: [{ startDate, endDate }], ...body });
  const headers = [...(j.dimensionHeaders || []).map(h => h.name), ...(j.metricHeaders || []).map(h => h.name)];
  const rows = (j.rows || []).map(r => [...(r.dimensionValues || []).map(v => v.value), ...(r.metricValues || []).map(v => Number(v.value))]);
  return { startDate, endDate, headers, rows };
}

// One URL, one page: drop the query, the fragment and www, and fold /index.html into its folder. The property is a domain
// property, so it also holds the subdomains (webtoe.openaudiovisual.com): those keep their host, they are another site.
export function pagePath(url) {
  try {
    const u = new URL(url, ORIGIN);
    const p = u.pathname.replace(/index\.html$/, '') || '/';
    return /^(www\.)?openaudiovisual\.com$/.test(u.hostname) ? p : u.hostname + p;
  } catch { return url; }
}

// Rank = impressions + 20 × clicks. Impressions say what Google already shows; a click is worth far more than one look,
// and 20 is roughly 1 / the site's CTR, so a page with clicks is not buried under one that is only seen.
export function rank(pull) {
  const pages = new Map();
  const add = (p) => pages.get(p) || pages.set(p, { page: p, imp90: 0, clk90: 0, pos90: 0, imp28: 0, clk28: 0, queries: [] }).get(p);
  for (const r of pull.sc90page.rows) { const e = add(pagePath(r.keys[0])); e.pos90 = (e.pos90 * e.imp90 + r.position * r.impressions) / (e.imp90 + r.impressions || 1); e.imp90 += r.impressions; e.clk90 += r.clicks; }
  for (const r of pull.sc28page.rows) { const e = add(pagePath(r.keys[0])); e.imp28 += r.impressions; e.clk28 += r.clicks; }
  for (const r of pull.sc90pageQuery.rows) add(pagePath(r.keys[0])).queries.push({ q: r.keys[1], imp: r.impressions, clk: r.clicks, pos: r.position });
  const out = [...pages.values()].map(e => ({ ...e, score: e.imp90 + 20 * e.clk90, queries: e.queries.sort((a, b) => b.imp - a.imp).slice(0, 8) }));
  return out.sort((a, b) => b.score - a.score);
}

function printRank(list, n = 40) {
  console.log('rank  score   imp90  clk90  pos90  imp28  clk28  page');
  list.slice(0, n).forEach((e, i) => console.log(
    String(i + 1).padStart(4), String(e.score).padStart(6), String(e.imp90).padStart(7), String(e.clk90).padStart(6),
    e.pos90.toFixed(1).padStart(6), String(e.imp28).padStart(6), String(e.clk28).padStart(6), ' ' + e.page,
    e.queries.length ? `\n${' '.repeat(43)}↳ ${e.queries.slice(0, 4).map(q => q.q.length > 48 ? q.q.slice(0, 47) + '…' : q.q).join(' · ')}` : ''));
}

async function main() {
  const rankDir = flag('--rank');
  if (rankDir) {
    const load = (n) => JSON.parse(fs.readFileSync(path.join(rankDir, n + '.json'), 'utf8'));
    printRank(rank({ sc90page: load('sc90page'), sc28page: load('sc28page'), sc90pageQuery: load('sc90pageQuery') }), Number(flag('--top') || 40));
    return;
  }
  const out = flag('--out') || path.join(os.homedir(), '.cache/openaudiovisual/search-console', new Date().toLocaleDateString('sv-SE'));
  fs.mkdirSync(out, { recursive: true });
  const { token: tok, email } = await token();
  // Search Console's final data trails by about three days; GA4's by one.
  const scEnd = day(3), gaEnd = day(1);
  const pull = {};
  try {
    pull.sc90page = await sc(tok, day(92), scEnd, ['page']);
    pull.sc28page = await sc(tok, day(30), scEnd, ['page']);
    pull.sc90pageQuery = await sc(tok, day(92), scEnd, ['page', 'query']);
    pull.sc28pageQuery = await sc(tok, day(30), scEnd, ['page', 'query']);
    pull.sc90query = await sc(tok, day(92), scEnd, ['query']);
    pull.sc90date = await sc(tok, day(92), scEnd, ['date']);
    pull.sc90country = await sc(tok, day(92), scEnd, ['country']);
    pull.sc90device = await sc(tok, day(92), scEnd, ['device']);
  } catch (e) {
    if (e.status === 403) console.error(`✗ Search Console said 403 for ${SITE}.\n  Add ${email} as a user (Restricted is enough) under Search Console → Settings → Users and permissions, then rerun.`);
    throw e;
  }
  if (GA4) try {
    const m = (...n) => n.map(name => ({ name }));
    pull.ga90landing = await ga(tok, day(91), gaEnd, { dimensions: m('landingPage', 'sessionDefaultChannelGroup'), metrics: m('sessions', 'activeUsers', 'engagementRate', 'averageSessionDuration'), limit: 2000 });
    pull.ga28landing = await ga(tok, day(29), gaEnd, { dimensions: m('landingPage', 'sessionDefaultChannelGroup'), metrics: m('sessions', 'activeUsers', 'engagementRate', 'averageSessionDuration'), limit: 2000 });
    pull.ga90pages = await ga(tok, day(91), gaEnd, { dimensions: m('pagePath'), metrics: m('screenPageViews', 'activeUsers', 'userEngagementDuration'), limit: 2000 });
    pull.ga90channels = await ga(tok, day(91), gaEnd, { dimensions: m('sessionDefaultChannelGroup'), metrics: m('sessions', 'activeUsers', 'engagementRate'), limit: 50 });
  } catch (e) {
    console.error(`! GA4 ${GA4}: ${e.message} (the Search Console part is saved; GA4 is optional)`);
  }
  for (const [k, v] of Object.entries(pull)) fs.writeFileSync(path.join(out, k + '.json'), JSON.stringify(v, null, 1));
  const ranking = rank(pull);
  fs.writeFileSync(path.join(out, 'ranking.json'), JSON.stringify(ranking, null, 1));
  const sum = (rows, k) => rows.reduce((s, r) => s + r[k], 0);
  console.log(`${SITE}  90 d: ${sum(pull.sc90page.rows, 'impressions')} impressions, ${sum(pull.sc90page.rows, 'clicks')} clicks, ${pull.sc90page.rows.length} pages, ${pull.sc90query.rows.length} queries`);
  console.log(`${' '.repeat(SITE.length)}  28 d: ${sum(pull.sc28page.rows, 'impressions')} impressions, ${sum(pull.sc28page.rows, 'clicks')} clicks`);
  console.log(`raw → ${out}\n`);
  printRank(ranking, Number(flag('--top') || 40));
}

if (isMain(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
