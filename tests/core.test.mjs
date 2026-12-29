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
