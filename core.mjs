// SitePulse HK shared core logic (browser + GitHub Actions checker + tests)
export const RECORD_TYPES = { A: 1, NS: 2, CNAME: 5, SOA: 6, MX: 15, TXT: 16, AAAA: 28, CAA: 257 };

export function normalizeUrl(input) {
  let s = String(input || '').trim();
  if (!s) throw new Error('empty url');
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(s) && !/^https?:\/\//i.test(s)) throw new Error('only http/https');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  const u = new URL(s);
  if (!['http:', 'https:'].includes(u.protocol)) throw new Error('only http/https');
  if (u.username || u.password) throw new Error('credentials in url not allowed');
  u.hash = '';
  return u.toString();
}
export function hostnameOf(url) { return new URL(normalizeUrl(url)).hostname.toLowerCase(); }
export function slugId(name, url) {
  const base = (name || hostnameOf(url)).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return base || hostnameOf(url).replace(/\./g, '-');
}
export function parseIpList(s) {
  if (Array.isArray(s)) return s.map(x => String(x).trim()).filter(Boolean);
  return String(s || '').split(/[\s,;|]+/).map(x => x.trim()).filter(Boolean);
}
export function isPrivateIp(ip) {
  const s = String(ip || '').trim().toLowerCase();
  if (s.includes(':')) { // IPv6
    return s === '::1' || s.startsWith('fe8') || s.startsWith('fe9') || s.startsWith('fea') || s.startsWith('feb')
      || s.startsWith('fc') || s.startsWith('fd') || s.startsWith('::ffff:127.') || s.startsWith('::ffff:10.')
      || s.startsWith('::ffff:192.168.');
  }
  const p = s.split('.').map(Number);
  if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return true; // invalid = treat unsafe
  const [a, b] = p;
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31)
    || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}
export function matchExpected(resolvedIps, expectedIps, ipVariable) {
  const exp = parseIpList(expectedIps);
  if (ipVariable) return 'variable';
  if (!exp.length) return 'not-set';
  const set = new Set((resolvedIps || []).map(x => String(x).trim().toLowerCase()));
  return exp.some(ip => set.has(ip.toLowerCase())) ? 'match' : 'mismatch';
}
export function parseDohAnswers(json, typeName) {
  const want = RECORD_TYPES[typeName];
  const answers = Array.isArray(json?.Answer) ? json.Answer : [];
  return answers.filter(a => a.type === want).map(a => ({ data: String(a.data).replace(/\.$/, ''), ttl: a.TTL ?? null }));
}
export function verdict({ dnsOk, ipMatch, httpStatus, httpOk, keywordOk, ms,
  certDaysLeft, domainDaysLeft, sourcesAgree: agree, statusOk, redirectOk, ipv6Ok }) {
  if (!dnsOk || httpOk === false) return 'down';
  // An explicitly expected status (even 404) that matches is not "down".
  if (statusOk !== true && typeof httpStatus === 'number' && httpStatus >= 400) return 'down';
  if (ipMatch === 'mismatch' || keywordOk === false || (typeof ms === 'number' && ms > 3000)) return 'warn';
  if (expiryWarn(certDaysLeft, domainDaysLeft)) return 'warn';
  if (agree === false || statusOk === false || redirectOk === false || ipv6Ok === false) return 'warn';
  return 'up';
}
// Batch format per line: URL  OR  名稱,網址,預期IP(多個用|分隔),關鍵字
export function parseBatch(text) {
  const out = [], errors = [];
  String(text || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean).forEach((line, i) => {
    try {
      const parts = line.split(/[,;\t]/).map(x => x.trim());
      let name = '', url = '', ips = '', keyword = '';
      if (parts.length === 1) { url = parts[0]; }
      else if (/^(https?:\/\/)?[\w.-]+\.[a-z]{2,}/i.test(parts[0]) && !/[\u4e00-\u9fff]/.test(parts[0])) {
        [url, ips = '', keyword = ''] = parts;
      } else { [name, url, ips = '', keyword = ''] = parts; }
      const norm = normalizeUrl(url);
      out.push({ id: slugId(name, norm), name: name || hostnameOf(norm), url: norm, group: '', expectedIps: parseIpList(ips), expectedCname: '', keyword, ipVariable: false, enabled: true });
    } catch (e) { errors.push({ line: i + 1, text: line, error: e.message }); }
  });
  return { monitors: out, errors };
}
export function csvEscape(v) { const s = String(v ?? ''); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
export function toCsv(rows) { return rows.map(r => r.map(csvEscape).join(',')).join('\n'); }
export function dedupeMonitors(list) {
  const seen = new Map();
  for (const m of list || []) { const key = normalizeUrl(m.url); if (!seen.has(key)) seen.set(key, { ...m, url: key, id: m.id || slugId(m.name, key) }); }
  return [...seen.values()];
}

// ---- v0.3 additions ----
export function daysLeft(dateStr, now = Date.now()) {
  const t = Date.parse(dateStr || '');
  if (!Number.isFinite(t)) return null;
  return Math.floor((t - now) / 864e5);
}
export function expiryWarn(...days) {
  return days.some(d => typeof d === 'number' && d <= 30);
}
// sets: array of IP arrays, or null for a source that failed to answer.
// Returns true/false, or null when fewer than two sources answered (unknown, not disagreement).
export function sourcesAgree(sets) {
  const ok = (sets || []).filter(s => Array.isArray(s) && s.length);
  if (ok.length < 2) return null;
  const norm = s => [...new Set(s.map(x => String(x).trim().toLowerCase()))].sort().join('|');
  return ok.every(s => norm(s) === norm(ok[0]));
}
export function uptimeStats(entries, now = Date.now()) {
  const out = {};
  for (const [key, span] of [['h24', 864e5], ['d7', 7 * 864e5], ['d30', 30 * 864e5]]) {
    const inWin = (entries || []).filter(e => { const t = Date.parse(e.at); return Number.isFinite(t) && t > now - span && t <= now; });
    out[key] = inWin.length
      ? { pct: Math.round(1000 * inWin.filter(e => e.status === 'up').length / inWin.length) / 10, n: inWin.length }
      : { pct: null, n: 0 };
  }
  return out;
}
export function sparklinePoints(values, width = 120, height = 28) {
  const vals = (values || []).filter(v => typeof v === 'number' && Number.isFinite(v));
  if (vals.length < 2) return '';
  const max = Math.max(...vals), min = Math.min(...vals), range = max - min || 1;
  return vals.map((v, i) => `${(i * width / (vals.length - 1)).toFixed(1)},${(height - 2 - (v - min) / range * (height - 4)).toFixed(1)}`).join(' ');
}
export function sanitizeMonitor(m) {
  const url = normalizeUrl(m.url);
  const st = parseInt(m.expectedStatus, 10);
  return { id: m.id || slugId(m.name, url), name: String(m.name || hostnameOf(url)), url,
    group: String(m.group || ''), expectedIps: parseIpList(m.expectedIps),
    expectedCname: String(m.expectedCname || ''), keyword: String(m.keyword || ''),
    ipVariable: !!m.ipVariable, enabled: m.enabled !== false,
    expectedStatus: Number.isInteger(st) && st >= 100 && st <= 599 ? st : null,
    expectedRedirect: m.expectedRedirect ? normalizeUrl(m.expectedRedirect) : '',
    checkIpv6: !!m.checkIpv6 };
}
// Alert only on a real transition, never repeat the same state (anti-spam dedupe).
export function alertKind(prev, next) {
  if (!prev || !next || prev === next) return null;
  if (next === 'down') return 'down';
  if (prev === 'down' && next === 'up') return 'recovered';
  if (prev === 'up' && next === 'warn') return 'warn';
  return null;
}
export function encodeShare(monitors) {
  const json = JSON.stringify((monitors || []).map(sanitizeMonitor));
  const bytes = new TextEncoder().encode(json);
  let bin = ''; bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function decodeShare(s) {
  const b64 = String(s || '').replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64 + '='.repeat((4 - b64.length % 4) % 4));
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
  const list = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(list)) throw new Error('bad share data');
  return list.slice(0, 200).map(sanitizeMonitor);
}
export const REFERENCE_PACK = [
  { id: 'quad9-9999', name: 'Quad9 DNS 9.9.9.9（參考）', url: 'https://dns.quad9.net/', group: '參考 Reference',
    expectedIps: ['9.9.9.9', '149.112.112.112'], expectedCname: '', keyword: '', ipVariable: false, enabled: true,
    expectedStatus: null, expectedRedirect: '', checkIpv6: true },
  { id: 'opendns-208', name: 'OpenDNS 208.67.222.222（參考）', url: 'https://doh.opendns.com/', group: '參考 Reference',
    expectedIps: ['208.67.222.222', '208.67.220.220'], expectedCname: '', keyword: '', ipVariable: false, enabled: true,
    expectedStatus: null, expectedRedirect: '', checkIpv6: false },
];

// ---- export records (local history + current results) ----
export const RECORD_FIELDS = ['checkedAt','name','url','status','ips','expectedIps','ipMatch','ms','error'];
export function buildExportRecords({ monitors = [], history = [], results = {}, scheduled = {}, filterId = '' } = {}) {
  const byId = new Map((monitors || []).map(m => [m.id, m]));
  const seen = new Set(); const out = [];
  const push = (id, r, at) => {
    if (!r || !r.status) return;
    if (filterId && id !== filterId) return;
    const checkedAt = at || r.checkedAt || r.at || '';
    const key = id + '|' + checkedAt + '|' + r.status;
    if (seen.has(key)) return; seen.add(key);
    const m = byId.get(id) || {};
    const ips = r.ips || [];
    const expectedIps = m.expectedIps || r.expectedIps || [];
    const warnings = [...(r.warnings || []), r.error || ''].filter(Boolean).join('; ');
    out.push({ checkedAt, name: m.name || r.name || id, url: m.url || r.url || '', status: r.status,
      ips: Array.isArray(ips) ? ips.join(' ') : String(ips), expectedIps: (expectedIps || []).join(' '),
      ipMatch: r.ipMatch || (ips.length ? matchExpected(ips, expectedIps, m.ipVariable) : ''),
      ms: r.ms ?? null, error: warnings });
  };
  for (const h of history || []) push(h.id, h, h.at);
  for (const m of monitors || []) push(m.id, results[m.id] || scheduled[m.id]);
  return out.sort((a, b) => String(a.checkedAt).localeCompare(String(b.checkedAt)));
}
export function recordsToCsv(records, headers = RECORD_FIELDS) {
  const rows = [headers, ...(records || []).map(r => RECORD_FIELDS.map(f => r[f] ?? ''))];
  return '\uFEFF' + rows.map(r => r.map(csvEscape).join(',')).join('\r\n');
}
