import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeUrl, isPrivateIp, matchExpected, parseDohAnswers, verdict, parseBatch, dedupeMonitors } from '../core.mjs';

test('normalizeUrl adds https and rejects credentials', () => {
  assert.equal(normalizeUrl('example.com'), 'https://example.com/');
  assert.throws(() => normalizeUrl('https://user:pass@example.com'));
  assert.throws(() => normalizeUrl('ftp://example.com'));
});
test('isPrivateIp blocks private/reserved/invalid', () => {
  for (const ip of ['127.0.0.1','10.0.0.5','192.168.1.1','172.16.0.1','169.254.169.254','::1','fd00::1','999.1.1.1']) assert.equal(isPrivateIp(ip), true, ip);
  for (const ip of ['203.0.113.10','8.8.8.8','2606:4700:4700::1111']) assert.equal(isPrivateIp(ip), false, ip);
});
test('matchExpected four states', () => {
  assert.equal(matchExpected(['1.2.3.4'], ['1.2.3.4'], false), 'match');
  assert.equal(matchExpected(['1.2.3.4'], ['5.6.7.8'], false), 'mismatch');
  assert.equal(matchExpected(['1.2.3.4'], [], false), 'not-set');
  assert.equal(matchExpected(['1.2.3.4'], ['5.6.7.8'], true), 'variable');
});
test('parseDohAnswers filters by type', () => {
  const j = { Answer: [{type:5,data:'target.example.net.',TTL:300},{type:1,data:'203.0.113.10',TTL:60}] };
  assert.deepEqual(parseDohAnswers(j,'A'), [{data:'203.0.113.10',ttl:60}]);
  assert.deepEqual(parseDohAnswers(j,'CNAME'), [{data:'target.example.net',ttl:300}]);
});
test('verdict layers', () => {
  assert.equal(verdict({dnsOk:true,ipMatch:'match',httpStatus:200,httpOk:true,ms:100}), 'up');
  assert.equal(verdict({dnsOk:true,ipMatch:'mismatch',httpStatus:200,httpOk:true}), 'warn');
  assert.equal(verdict({dnsOk:true,ipMatch:'match',httpStatus:200,httpOk:true,keywordOk:false}), 'warn');
  assert.equal(verdict({dnsOk:false,ipMatch:'not-set',httpOk:false}), 'down');
  assert.equal(verdict({dnsOk:true,ipMatch:'match',httpStatus:500,httpOk:false}), 'down');
});
test('parseBatch mixed formats and errors', () => {
  const { monitors, errors } = parseBatch('https://a.example.com\n我的網站,https://b.example.org,203.0.113.10|203.0.113.11,歡迎\nnot a url ::');
  assert.equal(monitors.length, 2);
  assert.deepEqual(monitors[1].expectedIps, ['203.0.113.10','203.0.113.11']);
  assert.equal(monitors[1].keyword, '歡迎');
  assert.equal(errors.length, 1);
});
test('dedupeMonitors by url', () => {
  assert.equal(dedupeMonitors([{name:'a',url:'example.com'},{name:'b',url:'https://example.com/'}]).length, 1);
});

import { daysLeft, expiryWarn, sourcesAgree, uptimeStats, sparklinePoints, sanitizeMonitor, alertKind, encodeShare, decodeShare, REFERENCE_PACK, buildExportRecords, recordsToCsv, RECORD_FIELDS } from '../core.mjs';
test('daysLeft and expiryWarn 30-day threshold', () => {
  const now = Date.parse('2026-12-29T00:00:00Z');
  assert.equal(daysLeft('2027-01-28T00:00:00Z', now), 30);
  assert.equal(daysLeft('not-a-date', now), null);
  assert.equal(expiryWarn(30, null), true);
  assert.equal(expiryWarn(31, 90), false);
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:200,certDaysLeft:10}), 'warn');
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:200,domainDaysLeft:5}), 'warn');
});
test('sourcesAgree three-source compare, unknown when <2 answer', () => {
  assert.equal(sourcesAgree([['1.1.1.1'],['1.1.1.1'],['1.1.1.1']]), true);
  assert.equal(sourcesAgree([['1.1.1.1'],['8.8.8.8'],['1.1.1.1']]), false);
  assert.equal(sourcesAgree([['1.1.1.1'],null,null]), null);
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:200,sourcesAgree:false}), 'warn');
});
test('uptimeStats windows and empty history', () => {
  const now = Date.parse('2026-12-29T12:00:00Z');
  const h = [{at:'2026-12-29T11:00:00Z',status:'up',ms:100},{at:'2026-12-29T10:00:00Z',status:'down',ms:0},
             {at:'2026-12-20T10:00:00Z',status:'up',ms:120}];
  const st = uptimeStats(h, now);
  assert.equal(st.h24.pct, 50); assert.equal(st.d30.n, 3);
  assert.equal(uptimeStats([], now).h24.pct, null);
  assert.ok(sparklinePoints([100,200,150]).includes(','));
  assert.equal(sparklinePoints([100]), '');
});
test('sanitizeMonitor new fields and expected-status verdict', () => {
  const m = sanitizeMonitor({name:'x',url:'example.com',expectedStatus:'404',expectedRedirect:'example.com/home',checkIpv6:1});
  assert.equal(m.expectedStatus, 404); assert.equal(m.checkIpv6, true);
  assert.equal(sanitizeMonitor({url:'example.com',expectedStatus:999}).expectedStatus, null);
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:404,statusOk:true}), 'up');
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:200,statusOk:false}), 'warn');
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:200,redirectOk:false}), 'warn');
  assert.equal(verdict({dnsOk:true,httpOk:true,httpStatus:200,ipv6Ok:false}), 'warn');
});
test('alertKind transition dedupe (no repeat spam)', () => {
  assert.equal(alertKind('up','down'), 'down');
  assert.equal(alertKind('down','down'), null);
  assert.equal(alertKind('down','up'), 'recovered');
  assert.equal(alertKind('up','warn'), 'warn');
  assert.equal(alertKind(undefined,'down'), null);
  assert.equal(alertKind('up','up'), null);
});
test('share encode/decode roundtrip with Chinese names', () => {
  const list = [{name:'我的網站',url:'example.com',expectedIps:['203.0.113.10'],expectedStatus:200,checkIpv6:true}];
  const back = decodeShare(encodeShare(list));
  assert.equal(back[0].name, '我的網站'); assert.equal(back[0].expectedStatus, 200);
  assert.throws(() => decodeShare('!!!not-base64!!!'));
});
test('reference pack Quad9 and OpenDNS expected IPs', () => {
  assert.deepEqual(REFERENCE_PACK[0].expectedIps, ['9.9.9.9','149.112.112.112']);
  assert.deepEqual(REFERENCE_PACK[1].expectedIps, ['208.67.222.222','208.67.220.220']);
});

test('export records: history + current, filter, fields, CSV BOM and escaping', () => {
  const monitors=[{id:'a',name:'我的網站,甲',url:'https://example.com/',expectedIps:['203.0.113.10']},
                  {id:'b',name:'乙站',url:'https://example.org/',expectedIps:[]}];
  const history=[{at:'2026-12-29T00:00:00Z',id:'a',status:'up',ips:['203.0.113.10'],ms:120,error:''},
                 {at:'2026-12-29T01:00:00Z',id:'b',status:'down',ips:[],ms:null,error:'DNS "fail"\nretry'}];
  const results={a:{status:'warn',ips:['203.0.113.11'],ipMatch:'mismatch',ms:900,checkedAt:'2026-12-29T02:00:00Z',error:'slow'}};
  const all=buildExportRecords({monitors,history,results});
  assert.equal(all.length,3);
  assert.deepEqual(Object.keys(all[0]), RECORD_FIELDS);
  assert.equal(all[0].name,'我的網站,甲'); assert.equal(all[0].ipMatch,'match');
  assert.equal(all[2].ipMatch,'mismatch'); assert.equal(all[2].expectedIps,'203.0.113.10');
  assert.equal(buildExportRecords({monitors,history,results,filterId:'b'}).length,1);
  assert.equal(buildExportRecords({monitors,history:[],results:{}}).length,0);
  const csv=recordsToCsv(all);
  assert.equal(csv.charCodeAt(0),0xFEFF);
  assert.ok(csv.includes('"我的網站,甲"'));
  assert.ok(csv.includes('"DNS ""fail""\nretry"'));
  assert.ok(csv.split('\r\n')[0].endsWith('error'));
});
