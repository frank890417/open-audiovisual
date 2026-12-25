#!/usr/bin/env node
// semiont/traffic.mjs — how many visits there were, and how many are left once the known machines are taken out.
//
//   OAV_GA_KEY=<service-account.json> OAV_GA_PROPERTY=<GA4 property id> node semiont/traffic.mjs
//   … node semiont/traffic.mjs --end 2026-12-24     # the 28 days that ended that day, and the 28 before (a baseline)
//
// Two columns, always side by side: `surface` is what GA4 says, `net` is the same question without MACHINES below.
// `controllers` is the funnel of the controller pages, in people (net): saw a page → played it → took something along.
// It reads GA4 and writes nothing. The key and the property are the author's and stay outside this repository; without
// them signals.mjs reports the sense as missing (semiont/CHASSIS.md, gene 6). No dependency: the sign-in is node:crypto.

import fs from 'node:fs';
import crypto from 'node:crypto';
import { isMain } from '../tools/site/is-main.mjs';

/**
 * What "net" leaves out: two countries whose sessions are almost never engaged, and two referral-spam sources. The few
 * real people in both countries go with them. The measurements behind the list are kept outside this repository.
 * Changing this list breaks the comparison with every earlier net number: write the day into SIGNALS.md.
 */
export const MACHINES = { country: ['Singapore', 'China'], sessionSource: ['aocr.org', 'creativecoding-in'] };

/** One controller's own page, in either language: not the library's index, not the verify and web-midi tools. */
export const CONTROLLER_PAGE = '(/zh)?/controllers/[^/]+/';
/** funnel step → the events that count for it (assets/track.js). `took` is one person once, whichever way they took it. */
export const FUNNEL = {
  played: ['oav_controller_play'],
  copied: ['oav_copy'],
  exported: ['oav_export_download'],
  took: ['oav_copy', 'oav_export_download'],
  sentToDesktop: ['oav_send_to_desktop'],
  nextStep: ['oav_next_step'],
};

const inList = (fieldName, values) => ({ filter: { fieldName, inListFilter: { values } } });
const and = (...expressions) => ({ andGroup: { expressions } });
const NET = Object.entries(MACHINES).map(([field, values]) => ({ notExpression: inList(field, values) }));
const ON_CONTROLLER = { filter: { fieldName: 'pagePath', stringFilter: { matchType: 'FULL_REGEXP', value: CONTROLLER_PAGE } } };

const day = (end, back) => new Date(Date.parse(`${end}T00:00:00Z`) - back * 86400e3).toISOString().slice(0, 10);

/** The 28 days that end on `end` (YYYY-MM-DD), and the 28 before them. */
export function windows(end) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(end || '') || Number.isNaN(Date.parse(`${end}T00:00:00Z`))) throw new Error(`not a day: ${end}`);
  return { now: { startDate: day(end, 27), endDate: end }, before: { startDate: day(end, 55), endDate: day(end, 28) } };
}

/** Every question for GA4, by name. One report has no dimension, so it answers with one row (or none, which is zero). */
export function requests({ now, before }) {
  const ask = (range, metrics, filter) => ({ dateRanges: [range], metrics: metrics.map((name) => ({ name })), ...(filter && { dimensionFilter: filter }) });
  const TOTAL = ['sessions', 'activeUsers', 'engagedSessions'];
  const out = {
    'surface.now': ask(now, TOTAL), 'surface.before': ask(before, TOTAL),
    'net.now': ask(now, TOTAL, and(...NET)), 'net.before': ask(before, TOTAL, and(...NET)),
  };
  for (const [when, range] of Object.entries({ now, before })) {
    out[`controllers.${when}.visitors`] = ask(range, ['totalUsers'], and(...NET, ON_CONTROLLER));
    for (const [step, events] of Object.entries(FUNNEL)) out[`controllers.${when}.${step}`] = ask(range, ['totalUsers'], and(...NET, ON_CONTROLLER, inList('eventName', events)));
  }
  return out;
}

/**
 * GA4's answers, by the names of the questions, folded into { surface, net, controllers }. A question nobody matches comes back
 * as a report with no headers and no rows: that is a zero. No report at all is an error, never a zero.
 */
export function fold(asked, answers) {
  const out = {};
  for (const [name, { metrics }] of Object.entries(asked)) {
    const report = answers[name];
    if (!report?.kind) throw new Error(`GA4 did not answer ${name}`);
    const values = metrics.map((m, i) => [m.name, Number(report.rows?.[0]?.metricValues?.[i]?.value ?? 0)]);
    const keys = name.split('.'), last = keys.pop();
    const at = keys.reduce((o, k) => (o[k] ||= {}), out);
    at[last] = values.length === 1 ? values[0][1] : Object.fromEntries(values);
  }
  return out;
}

async function token(key) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const at = Math.floor(Date.now() / 1000), aud = 'https://oauth2.googleapis.com/token';
  const claim = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64({ iss: key.client_email, scope: 'https://www.googleapis.com/auth/analytics.readonly', aud, iat: at, exp: at + 600 })}`;
  const assertion = `${claim}.${crypto.sign('RSA-SHA256', Buffer.from(claim), key.private_key).toString('base64url')}`;
  const res = await fetch(aud, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion }), signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`Google sign-in answered ${res.status}`);
  return (await res.json()).access_token;
}

/** The whole reading; `null` and a line in `notes` when it cannot be taken. Never a half-filled table. */
export async function traffic(notes, { end, env = process.env } = {}) {
  if (!env.OAV_GA_KEY || !env.OAV_GA_PROPERTY) { notes.push('traffic: OAV_GA_KEY and OAV_GA_PROPERTY are not set'); return null; }
  try {
    // GA4 is still counting today, so a window ends yesterday (Taipei, the property's own day)
    const range = windows(end || day(new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' }), 1));
    let key;
    try { key = JSON.parse(fs.readFileSync(env.OAV_GA_KEY, 'utf8')); } catch { throw new Error('the file in OAV_GA_KEY cannot be read'); }   // not its path: notes are published
    const bearer = await token(key);
    const asked = requests(range), names = Object.keys(asked), answers = {};
    for (let i = 0; i < names.length; i += 5) {          // five reports is GA4's limit for one batch
      const part = names.slice(i, i + 5);
      const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(env.OAV_GA_PROPERTY)}:batchRunReports`, {
        method: 'POST', headers: { authorization: `Bearer ${bearer}`, 'content-type': 'application/json' },
        body: JSON.stringify({ requests: part.map((name) => asked[name]) }), signal: AbortSignal.timeout(30_000),
      });
      if (!res.ok) throw new Error(`GA4 answered ${res.status}`);
      const { reports = [] } = await res.json();
      part.forEach((name, n) => { answers[name] = reports[n]; });
    }
    return { days: range, leftOut: MACHINES, ...fold(asked, answers) };
  } catch (e) { notes.push(`traffic: ${String(e.message || e).split('\n')[0]}`); return null; }
}

if (isMain(import.meta.url)) {
  const argv = process.argv.slice(2), at = argv.indexOf('--end'), notes = [];
  const t = await traffic(notes, { end: at >= 0 ? argv[at + 1] || 'missing' : undefined });
  if (t) console.log(JSON.stringify(t, null, 2)); else { console.error(notes.join('\n')); process.exitCode = 1; }
}
