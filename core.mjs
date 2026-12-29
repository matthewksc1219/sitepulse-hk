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
export function verdict({ dnsOk, ipMatch, httpStatus, httpOk, keywordOk, ms }) {
  if (!dnsOk || httpOk === false || (typeof httpStatus === 'number' && httpStatus >= 400)) return 'down';
  if (ipMatch === 'mismatch' || keywordOk === false || (typeof ms === 'number' && ms > 3000)) return 'warn';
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
export function csvEscape(v) { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
export function toCsv(rows) { return rows.map(r => r.map(csvEscape).join(',')).join('\n'); }
export function dedupeMonitors(list) {
  const seen = new Map();
  for (const m of list || []) { const key = normalizeUrl(m.url); if (!seen.has(key)) seen.set(key, { ...m, url: key, id: m.id || slugId(m.name, key) }); }
  return [...seen.values()];
}
