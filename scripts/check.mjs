#!/usr/bin/env node
// SitePulse HK scheduled checker — runs in GitHub Actions (Node 20+, no dependencies).
// Reads monitors.json, checks DNS (Cloudflare + Google DoH) + HTTP + keyword,
// writes data/status.json and appends data/history.json (trimmed to 30 days).
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import tls from 'node:tls';
import { normalizeUrl, hostnameOf, parseDohAnswers, matchExpected, verdict, isPrivateIp, sourcesAgree, daysLeft, sanitizeMonitor } from '../core.mjs';

const TIMEOUT = 10000, MAX_BODY = 262144;
async function fetchTimeout(url, opts = {}) {
  const ctl = new AbortController(); const id = setTimeout(() => ctl.abort(), TIMEOUT);
  try { return await fetch(url, { ...opts, signal: ctl.signal, headers: { 'user-agent': 'SitePulseHK/1.0 (+uptime check of owner sites)', ...(opts.headers || {}) } }); }
  finally { clearTimeout(id); }
}
async function doh(host, type) {
  const urls = [`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
                `https://dns.google/resolve?name=${encodeURIComponent(host)}&type=${type}`,
                `https://dns.quad9.net/dns-query?name=${encodeURIComponent(host)}&type=${type}`];
  const outs = [];
  for (const u of urls) {
    try { const r = await fetchTimeout(u, { headers: { accept: 'application/dns-json' } }); const j = await r.json();
      outs.push({ status: j.Status, records: parseDohAnswers(j, type) }); }
    catch { outs.push(null); }
  }
  return outs;
}
function assertSafeTarget(url, ips) {
  const u = new URL(url);
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('blocked protocol');
  const port = u.port || (u.protocol === 'https:' ? '443' : '80');
  if (!['80', '443'].includes(port)) throw new Error('blocked port ' + port);
  if (['localhost'].includes(u.hostname) || u.hostname.endsWith('.local') || u.hostname.endsWith('.internal')) throw new Error('blocked hostname');
  if (ips.some(isPrivateIp)) throw new Error('blocked private/reserved IP');
}
async function checkHttp(m, ips) {
  let url = normalizeUrl(m.url); assertSafeTarget(url, ips);
  const t0 = Date.now();
  for (let hop = 0; hop <= 5; hop++) {
    const r = await fetchTimeout(url, { redirect: 'manual' });
    if ([301, 302, 303, 307, 308].includes(r.status) && r.headers.get('location')) {
      url = new URL(r.headers.get('location'), url).toString();
      const host = hostnameOf(url);
      const [a] = await doh(host, 'A'); const [aaaa] = await doh(host, 'AAAA');
      assertSafeTarget(url, [...(a?.records || []), ...(aaaa?.records || [])].map(x => x.data));
      continue;
    }
    let keywordOk;
    if (m.keyword) {
      const buf = await r.arrayBuffer();
      const text = new TextDecoder().decode(buf.slice(0, MAX_BODY));
      keywordOk = text.includes(m.keyword);
    } else { try { await r.body?.cancel(); } catch {} }
    return { httpStatus: r.status, httpOk: true, finalUrl: url, ms: Date.now() - t0, keywordOk };
  }
  throw new Error('too many redirects');
}
// TLS cert expiry: connect only to an already-validated public IP, SNI = hostname.
// rejectUnauthorized:false so an expired/self-signed cert can still be read and reported;
// this reads the date only, it does not trust the connection for data.
function certExpiry(host, ips) {
  const ip = (ips || []).find(x => !isPrivateIp(x));
  if (!ip) return Promise.resolve(null);
  return new Promise(resolve => {
    const isIpHost = /^[\d.]+$/.test(host) || host.includes(':');
    const sock = tls.connect({ host: ip, port: 443, servername: isIpHost ? undefined : host,
      rejectUnauthorized: false, timeout: TIMEOUT }, () => {
      const cert = sock.getPeerCertificate();
      sock.end();
      resolve(cert && cert.valid_to ? new Date(cert.valid_to).toISOString() : null);
    });
    sock.on('timeout', () => { sock.destroy(); resolve(null); });
    sock.on('error', () => resolve(null));
  });
}
const rdapCache = new Map();
async function domainExpiry(host) {
  // Naive registrable domain (last two labels); multi-part suffixes like co.uk may
  // return unknown — reported honestly as null, never guessed.
  const labels = host.split('.');
  if (labels.length < 2 || /^[\d.]+$/.test(host)) return null;
  const domain = labels.slice(-2).join('.');
  if (rdapCache.has(domain)) return rdapCache.get(domain);
  let out = null;
  try {
    const r = await fetchTimeout(`https://rdap.org/domain/${encodeURIComponent(domain)}`, { headers: { accept: 'application/rdap+json' } });
    if (r.ok) { const j = await r.json();
      const ev = (j.events || []).find(e => e.eventAction === 'expiration');
      if (ev?.eventDate) out = new Date(ev.eventDate).toISOString();
    }
  } catch {}
  rdapCache.set(domain, out);
  return out;
}
async function checkOne(rawM) {
  const m = sanitizeMonitor(rawM);
  const checkedAt = new Date().toISOString();
  try {
    const host = hostnameOf(m.url);
    const [aCf, aGg, aQ9] = await doh(host, 'A');
    const [aaaaCf, aaaaGg] = await doh(host, 'AAAA');
    const [cCf, cGg] = await doh(host, 'CNAME');
    const agree = sourcesAgree([aCf, aGg, aQ9].map(x => x ? x.records.map(r => r.data) : null));
    const pick = (x, y) => (x?.records?.length ? x : y);
    const ips = [...(pick(aCf, aGg)?.records || []), ...(pick(aaaaCf, aaaaGg)?.records || [])].map(r => r.data);
    const cname = (pick(cCf, cGg)?.records || [])[0]?.data || '';
    const dnsStatus = pick(aCf, aGg)?.status ?? null;
    const dnsOk = ips.length > 0 || !!cname;
    const ipMatch = matchExpected(ips, m.expectedIps, m.ipVariable);
    const cnameOk = !m.expectedCname || cname.toLowerCase() === String(m.expectedCname).toLowerCase().replace(/\.$/, '');
    let http = { httpOk: false };
    if (dnsOk) http = await checkHttp(m, ips);
    const isHttps = new URL(normalizeUrl(m.url)).protocol === 'https:';
    const [certExpiresAt, domainExpiresAt] = dnsOk
      ? await Promise.all([isHttps ? certExpiry(host, ips) : null, domainExpiry(host)])
      : [null, null];
    const certDaysLeft = daysLeft(certExpiresAt), domainDaysLeft = daysLeft(domainExpiresAt);
    const statusOk = m.expectedStatus == null ? undefined
      : (typeof http.httpStatus === 'number' && http.httpStatus === m.expectedStatus);
    const redirectOk = !m.expectedRedirect ? undefined
      : (!!http.finalUrl && http.finalUrl.startsWith(m.expectedRedirect));
    const ipv6 = (pick(aaaaCf, aaaaGg)?.records || []).map(r => r.data);
    const ipv6Ok = m.checkIpv6 ? ipv6.length > 0 : undefined;
    const warnings = [];
    if (agree === false) warnings.push('dns-sources-disagree');
    if (certDaysLeft != null && certDaysLeft <= 30) warnings.push('cert-expiring');
    if (domainDaysLeft != null && domainDaysLeft <= 30) warnings.push('domain-expiring');
    if (statusOk === false) warnings.push(`status-expected-${m.expectedStatus}-got-${http.httpStatus ?? 'none'}`);
    if (redirectOk === false) warnings.push('redirect-mismatch');
    if (ipv6Ok === false) warnings.push('no-ipv6');
    const status = verdict({ dnsOk, ipMatch: cnameOk ? ipMatch : 'mismatch', httpStatus: http.httpStatus, httpOk: http.httpOk, keywordOk: http.keywordOk, ms: http.ms,
      certDaysLeft, domainDaysLeft, sourcesAgree: agree, statusOk, redirectOk, ipv6Ok });
    return { id: m.id, name: m.name, url: m.url, status, ips, ipv6, cname, ipMatch, dnsStatus, sourcesAgree: agree,
             certExpiresAt, certDaysLeft, domainExpiresAt, domainDaysLeft,
             statusOk: statusOk ?? null, redirectOk: redirectOk ?? null, ipv6Ok: ipv6Ok ?? null,
             warnings, ...http, checkedAt,
             error: dnsOk ? '' : (dnsStatus === 3 ? 'NXDOMAIN' : dnsStatus === 2 ? 'SERVFAIL' : 'DNS no answer') };
  } catch (e) {
    return { id: m.id, name: m.name, url: m.url, status: 'down', ips: [], ipMatch: 'not-set', httpOk: false, checkedAt, error: String(e.message || e) };
  }
}
const cfg = JSON.parse(await readFile(new URL('../monitors.json', import.meta.url), 'utf8'));
const monitors = (cfg.monitors || []).filter(m => m.enabled !== false);
const results = [];
for (const m of monitors) results.push(await checkOne(m));
const generatedAt = new Date().toISOString();
await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(new URL('../data/status.json', import.meta.url),
  JSON.stringify({ generatedAt, summary: { up: results.filter(r => r.status === 'up').length, warn: results.filter(r => r.status === 'warn').length, down: results.filter(r => r.status === 'down').length, total: results.length }, results }, null, 2) + '\n');
let history = [];
try { history = JSON.parse(await readFile(new URL('../data/history.json', import.meta.url), 'utf8')); } catch {}
const cutoff = Date.now() - 30 * 864e5;
history = [...history.filter(h => Date.parse(h.at) > cutoff),
           ...results.map(r => ({ at: generatedAt, id: r.id, status: r.status, ms: r.ms ?? null }))].slice(-20000);
await writeFile(new URL('../data/history.json', import.meta.url), JSON.stringify(history) + '\n');
console.log(results.map(r => `${r.status.toUpperCase().padEnd(4)} ${r.name} ${r.httpStatus || ''} ${r.ms ?? ''}ms ips=${(r.ips || []).join(',')} ${r.error || ''}`).join('\n'));
if (process.env.GITHUB_OUTPUT) {
  const down = results.filter(r => r.status === 'down');
  await writeFile(process.env.GITHUB_OUTPUT, `down_count=${down.length}\ndown_names=${down.map(r => r.name).join(', ')}\n`, { flag: 'a' });
}
