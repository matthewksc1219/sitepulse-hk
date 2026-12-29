import { normalizeUrl, hostnameOf, slugId, parseIpList, matchExpected, parseDohAnswers, verdict, parseBatch, toCsv, dedupeMonitors } from './core.mjs';

const I18N = {
'zh-Hant':{title:'網站心跳',lang:'語言',mode:'模式',general:'一般',advanced:'進階',font:'字體',fontStd:'標準',fontBig:'大',fontXL:'特大',hero:'一堆網址，一眼睇晒有冇事',heroSub:'加入你自己嘅網址，查 DNS 解析到邊個 IP、係咪同預期對上、網站連唔連到。清單只存喺你部裝置，唔會上傳。',up:'正常',warn:'要留意',down:'出事',total:'全部',checkAll:'即時檢查全部',speak:'朗讀摘要',browserNote:'瀏覽器即時檢查：DNS 係真查詢；連線只係粗查有冇回應，準確狀態碼同關鍵字由定時檢查確認。',addTitle:'加入網址',fName:'名稱（可留空）',fUrl:'網址',fIps:'預期 IP（多個用逗號分隔，可留空）',fKeyword:'預期關鍵字（可留空）',fVariable:'CDN／Pages，IP 可以變',addBtn:'加入清單',batchTitle:'一次過加入一堆網址',batchHelp:'每行一個網址；或者：名稱,網址,預期IP,關鍵字',batchBtn:'批量加入',export:'匯出 monitors.json',import:'匯入 monitors.json',csv:'匯出結果 CSV',reset:'清空清單',localNote:'你喺呢頁改嘅清單只存喺呢部裝置。要定時監測新網址，匯出 monitors.json 放返入 GitHub 倉庫。',listTitle:'監測清單',search:'搜尋',empty:'清單係空。加入你自己嘅網址，資料只存喺呢部裝置，唔會上傳。',helpTitle:'點睇結果',helpUp:'正常：DNS 解析到、IP 對上（或未設定預期）、網站有回應。',helpWarn:'要留意：IP 同預期唔同、關鍵字搵唔到，或者回應好慢。CDN 站 IP 變係正常，記得剔「IP 可以變」。',helpDown:'出事：DNS 解析唔到，或者網站連唔到／回傳錯誤。',helpNote:'只監測自己擁有或獲授權嘅網站。定時檢查最密約 5 分鐘，GitHub 繁忙時可能延遲，唔好當即時警報系統用喺關鍵服務。',navOverview:'總覽',navAdd:'加入',navList:'清單',navHelp:'說明',footer:'冇廣告 · 開源 MIT · 清單預設只存裝置',notChecked:'未檢查',check:'即時檢查',remove:'移除',dns:'DNS 解析',ips:'IP',cname:'CNAME',expected:'預期 IP',match:'對上',mismatch:'唔對上',notSet:'未設定',variable:'IP 可變（CDN）',http:'連線',httpOk:'有回應（粗查）',httpFail:'冇回應',httpStatus:'狀態碼',ms:'回應',keyword:'關鍵字',kwOk:'搵到',kwFail:'搵唔到',lastRun:'定時檢查上次運行',noRun:'定時檢查未有紀錄，撳「即時檢查全部」先睇。',added:'已加入',batchDone:'批量加入完成',errors:'行有錯',checking:'檢查中…',summary:(u,w,d,t)=>`全部 ${t} 個網站，正常 ${u} 個，要留意 ${w} 個，出事 ${d} 個。`,records:'其他記錄',online:'已連上網，可以即時檢查。',offline:'而家冇網絡：清單照睇到，連返上網就會自動檢查。'},
'zh-Hans':{title:'网站心跳',lang:'语言',mode:'模式',general:'一般',advanced:'进阶',font:'字体',fontStd:'标准',fontBig:'大',fontXL:'特大',hero:'一堆网址，一眼看清有没有事',heroSub:'加入你自己的网址，查 DNS 解析到哪个 IP、是否与预期对上、网站连不连到。清单只存在你的装置，不会上传。',up:'正常',warn:'要留意',down:'出事',total:'全部',checkAll:'即时检查全部',speak:'朗读摘要',browserNote:'浏览器即时检查：DNS 是真查询；连线只是粗查有没有回应，准确状态码和关键字由定时检查确认。',addTitle:'加入网址',fName:'名称（可留空）',fUrl:'网址',fIps:'预期 IP（多个用逗号分隔，可留空）',fKeyword:'预期关键字（可留空）',fVariable:'CDN／Pages，IP 可以变',addBtn:'加入清单',batchTitle:'一次过加入一堆网址',batchHelp:'每行一个网址；或者：名称,网址,预期IP,关键字',batchBtn:'批量加入',export:'导出 monitors.json',import:'导入 monitors.json',csv:'导出结果 CSV',reset:'清空清单',localNote:'你在这页改的清单只存在这部装置。要定时监测新网址，导出 monitors.json 放回 GitHub 仓库。',listTitle:'监测清单',search:'搜寻',empty:'清单是空。加入你自己的网址，资料只存在这部装置，不会上传。',helpTitle:'怎样看结果',helpUp:'正常：DNS 解析到、IP 对上（或未设定预期）、网站有回应。',helpWarn:'要留意：IP 与预期不同、关键字找不到，或者回应很慢。CDN 站 IP 变是正常，记得勾「IP 可以变」。',helpDown:'出事：DNS 解析不到，或者网站连不到／回传错误。',helpNote:'只监测自己拥有或获授权的网站。定时检查最密约 5 分钟，GitHub 繁忙时可能延迟，不要当即时警报系统用在关键服务。',navOverview:'总览',navAdd:'加入',navList:'清单',navHelp:'说明',footer:'无广告 · 开源 MIT · 清单预设只存装置',notChecked:'未检查',check:'即时检查',remove:'移除',dns:'DNS 解析',ips:'IP',cname:'CNAME',expected:'预期 IP',match:'对上',mismatch:'不对上',notSet:'未设定',variable:'IP 可变（CDN）',http:'连线',httpOk:'有回应（粗查）',httpFail:'没回应',httpStatus:'状态码',ms:'回应',keyword:'关键字',kwOk:'找到',kwFail:'找不到',lastRun:'定时检查上次运行',noRun:'定时检查未有纪录，按「即时检查全部」先看。',added:'已加入',batchDone:'批量加入完成',errors:'行有错',checking:'检查中…',summary:(u,w,d,t)=>`全部 ${t} 个网站，正常 ${u} 个，要留意 ${w} 个，出事 ${d} 个。`,records:'其他记录',online:'已连上网，可以即时检查。',offline:'现在没网络：清单照看到，连回上网就会自动检查。'},
en:{title:'SitePulse HK',lang:'Language',mode:'Mode',general:'General',advanced:'Advanced',font:'Text',fontStd:'Standard',fontBig:'Large',fontXL:'Extra large',hero:'Many sites, one glance',heroSub:'Add your own sites and check which IP DNS resolves to, whether it matches what you expect, and whether the site responds. Your list stays on your device and is never uploaded.',up:'Up',warn:'Warning',down:'Down',total:'Total',checkAll:'Check all now',speak:'Read summary',browserNote:'Instant browser check: DNS is a real lookup; connectivity is a rough response test. Exact status codes and keywords are confirmed by the scheduled checker.',addTitle:'Add a site',fName:'Name (optional)',fUrl:'URL',fIps:'Expected IPs (comma separated, optional)',fKeyword:'Expected keyword (optional)',fVariable:'CDN / Pages, IP may change',addBtn:'Add to list',batchTitle:'Add many URLs at once',batchHelp:'One URL per line, or: name,url,expectedIP,keyword',batchBtn:'Add all',export:'Export monitors.json',import:'Import monitors.json',csv:'Export results CSV',reset:'Clear list',localNote:'Changes on this page stay on this device. To schedule-check new sites, export monitors.json back into the GitHub repository.',listTitle:'Monitor list',search:'Search',empty:'The list is empty. Add your own sites — data stays on this device and is never uploaded.',helpTitle:'Reading results',helpUp:'Up: DNS resolves, IP matches (or no expectation set), site responds.',helpWarn:'Warning: IP differs from expected, keyword missing, or slow response. CDN IPs change normally — tick “IP may change”.',helpDown:'Down: DNS fails, or the site cannot be reached / returns an error.',helpNote:'Only monitor sites you own or are authorised to check. Scheduled checks run at most about every 5 minutes and may be delayed when GitHub is busy; do not rely on this as a real-time alarm for critical services.',navOverview:'Overview',navAdd:'Add',navList:'List',navHelp:'Help',footer:'No ads · Open source MIT · List stays on your device by default',notChecked:'Not checked',check:'Check now',remove:'Remove',dns:'DNS',ips:'IPs',cname:'CNAME',expected:'Expected IP',match:'Match',mismatch:'Mismatch',notSet:'Not set',variable:'IP may change (CDN)',http:'Connection',httpOk:'Responded (rough check)',httpFail:'No response',httpStatus:'Status',ms:'Response',keyword:'Keyword',kwOk:'Found',kwFail:'Missing',lastRun:'Last scheduled run',noRun:'No scheduled run yet. Tap “Check all now”.',added:'Added',batchDone:'Batch add done',errors:'lines with errors',checking:'Checking…',summary:(u,w,d,t)=>`${t} sites: ${u} up, ${w} warning, ${d} down.`,records:'Other records',online:'Online — instant checks are available.',offline:'You are offline: your list still works, and checks will run automatically when you reconnect.'}
};
const $ = s => document.querySelector(s);
let lang = localStorage.getItem('sitepulse-lang') || 'zh-Hant';
let monitors = [], results = {}, scheduled = {};
const t = k => (I18N[lang] && I18N[lang][k]) || I18N['zh-Hant'][k] || k;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

function applyI18n(){
  document.documentElement.lang = lang === 'en' ? 'en' : (lang === 'zh-Hans' ? 'zh-Hans' : 'zh-Hant-HK');
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  $('#langSel').value = lang; render();
}
function save(){ localStorage.setItem('sitepulse-monitors-v3', JSON.stringify(monitors)); }
async function loadPreset(){
  try { const r = await fetch('monitors.json'); const j = await r.json(); return j.monitors || []; }
  catch { return []; }
}
async function loadScheduled(){
  try { const r = await fetch('data/status.json', {cache:'no-store'}); const j = await r.json();
    (j.results||[]).forEach(x => scheduled[x.id] = x);
    $('#lastRun').textContent = j.generatedAt ? `${t('lastRun')}：${new Date(j.generatedAt).toLocaleString()}` : t('noRun');
  } catch { $('#lastRun').textContent = t('noRun'); }
}
function renderNet(){ const el=$('#netStatus'); if(el) el.textContent = navigator.onLine ? '🟢 '+t('online') : '🟡 '+t('offline'); }
window.addEventListener('online', async ()=>{ renderNet(); for (const m of monitors) await checkOne(m); });
window.addEventListener('offline', renderNet);
function statusOf(m){ return (results[m.id] || scheduled[m.id] || {}).status || ''; }
function render(){
  const q = ($('#searchBox').value || '').toLowerCase();
  const list = monitors.filter(m => !q || (m.name+' '+m.url+' '+(m.group||'')).toLowerCase().includes(q));
  $('#emptyMsg').hidden = monitors.length > 0;
  let u=0,w=0,d=0;
  monitors.forEach(m=>{ const s=statusOf(m); if(s==='up')u++; else if(s==='warn')w++; else if(s==='down')d++; });
  $('#cUp').textContent=u; $('#cWarn').textContent=w; $('#cDown').textContent=d; $('#cTotal').textContent=monitors.length;
  const matchLabel = v => ({match:t('match'),mismatch:t('mismatch'),'not-set':t('notSet'),variable:t('variable')}[v]||'—');
  $('#cards').innerHTML = list.map(m=>{
    const r = results[m.id] || scheduled[m.id] || {};
    const adv = document.body.dataset.mode === 'advanced';
    const rows = [];
    if (r.ips) rows.push([t('ips'), r.ips.join(', ') || '—']);
    if (r.cname) rows.push([t('cname'), r.cname]);
    rows.push([t('expected'), (m.expectedIps||[]).join(', ') || '—', matchLabel(r.ipMatch || matchExpected(r.ips||[], m.expectedIps, m.ipVariable))]);
    if (r.httpStatus) rows.push([t('httpStatus'), r.httpStatus]);
    else if (typeof r.httpOk === 'boolean') rows.push([t('http'), r.httpOk ? t('httpOk') : t('httpFail')]);
    if (r.ms != null) rows.push([t('ms'), r.ms + ' ms']);
    if (m.keyword && typeof r.keywordOk === 'boolean') rows.push([t('keyword'), m.keyword + ' · ' + (r.keywordOk ? t('kwOk') : t('kwFail'))]);
    if (adv && r.records) rows.push([t('records'), Object.entries(r.records).map(([k,v])=>k+': '+(v.join(', ')||'—')).join(' ｜ ')]);
    if (r.checkedAt) rows.push([t('lastRun'), new Date(r.checkedAt).toLocaleString()]);
    if (r.error) rows.push(['⚠', r.error]);
    return `<article class="site ${esc(r.status||'')}">
      <h3>${esc(m.name)} <span class="badge ${esc(r.status||'')}">${r.status ? t(r.status) : t('notChecked')}</span></h3>
      <a class="url" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.url)}</a>
      ${m.group?`<div class="muted">${esc(m.group)}</div>`:''}
      <dl class="kv">${rows.map(([k,v,x])=>`<dt>${esc(k)}</dt><dd>${esc(v)}${x?` <strong>(${esc(x)})</strong>`:''}</dd>`).join('')}</dl>
      <div class="row"><button data-check="${esc(m.id)}">${t('check')}</button><button data-remove="${esc(m.id)}">${t('remove')}</button></div>
    </article>`;
  }).join('');
  document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>checkOne(monitors.find(m=>m.id===b.dataset.check)));
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{ monitors=monitors.filter(m=>m.id!==b.dataset.remove); save(); render(); });
}
async function doh(host, type){
  const urls = [
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
    `https://dns.google/resolve?name=${encodeURIComponent(host)}&type=${type}`];
  const outs = [];
  for (const u of urls){
    try { const r = await fetch(u, {headers:{accept:'application/dns-json'}}); const j = await r.json();
      outs.push({status:j.Status, records:parseDohAnswers(j,type)}); } catch { outs.push(null); }
  }
  return outs;
}
async function checkOne(m){
  if(!m) return;
  if(!navigator.onLine){ results[m.id]={status:'warn',error:t('offline')}; render(); return; }
  results[m.id] = {status:'', error:t('checking')}; render();
  const host = hostnameOf(m.url), adv = document.body.dataset.mode==='advanced';
  const types = adv ? ['A','AAAA','CNAME','NS','MX','TXT'] : ['A','AAAA','CNAME'];
  const dns = {};
  for (const ty of types){ const [cf, gg] = await doh(host, ty);
    const pick = cf?.records?.length ? cf : gg;
    dns[ty] = pick ? pick.records.map(r=>r.data) : [];
    dns[ty+'_status'] = pick ? pick.status : null;
  }
  const ips = [...dns.A, ...dns.AAAA];
  const dnsOk = ips.length>0 || dns.CNAME.length>0;
  const ipMatch = matchExpected(ips, m.expectedIps, m.ipVariable);
  let httpOk=false, ms=null; const t0=performance.now();
  try { await fetch(m.url, {mode:'no-cors', cache:'no-store'}); httpOk=true; } catch { httpOk=false; }
  ms = Math.round(performance.now()-t0);
  results[m.id] = { id:m.id, status:verdict({dnsOk, ipMatch, httpOk, ms}), ips, cname:dns.CNAME[0]||'', ipMatch, httpOk, ms,
    records: adv?{NS:dns.NS,MX:dns.MX,TXT:dns.TXT}:undefined, checkedAt:new Date().toISOString(),
    error: dnsOk?'':('DNS: '+(dns.A_status===3?'NXDOMAIN':dns.A_status===2?'SERVFAIL':'no answer')) };
  render();
}
function download(name, text, type='application/json'){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$('#addForm').onsubmit = e=>{ e.preventDefault();
  try { const url=normalizeUrl($('#fUrl').value); const name=$('#fName').value.trim()||hostnameOf(url);
    monitors = dedupeMonitors([...monitors, {id:slugId(name,url), name, url, group:'', expectedIps:parseIpList($('#fIps').value), expectedCname:'', keyword:$('#fKeyword').value.trim(), ipVariable:$('#fVariable').checked, enabled:true}]);
    save(); e.target.reset(); render();
  } catch(err){ alert(err.message); } };
$('#batchBtn').onclick = ()=>{ const {monitors:added, errors}=parseBatch($('#batchText').value);
  monitors=dedupeMonitors([...monitors,...added]); save(); render();
  $('#batchMsg').textContent = `${t('batchDone')}：+${added.length}` + (errors.length?`，${errors.length} ${t('errors')}（${errors.map(e=>e.line).join(', ')}）`:''); };
$('#checkAllBtn').onclick = async ()=>{ for (const m of monitors) await checkOne(m); };
$('#speakBtn').onclick = ()=>{ const s=t('summary')(+$('#cUp').textContent,+$('#cWarn').textContent,+$('#cDown').textContent,monitors.length);
  const u=new SpeechSynthesisUtterance(s); u.lang = lang==='en'?'en-US':(lang==='zh-Hans'?'zh-CN':'zh-HK'); speechSynthesis.cancel(); speechSynthesis.speak(u); };
$('#exportBtn').onclick = ()=>download('monitors.json', JSON.stringify({version:1,monitors},null,2));
$('#csvBtn').onclick = ()=>{ const rows=[['name','url','status','ips','ipMatch','httpStatus','ms','checkedAt'],
  ...monitors.map(m=>{const r=results[m.id]||scheduled[m.id]||{};return[m.name,m.url,r.status||'',(r.ips||[]).join(' '),r.ipMatch||'',r.httpStatus||'',r.ms??'',r.checkedAt||''];})];
  download('sitepulse-results.csv', toCsv(rows), 'text/csv'); };
$('#importFile').onchange = async e=>{ const f=e.target.files[0]; if(!f)return;
  try{ const j=JSON.parse(await f.text()); monitors=dedupeMonitors(j.monitors||j); save(); render(); }catch(err){ alert(err.message); } };
$('#resetBtn').onclick = async ()=>{ monitors=await loadPreset(); save(); render(); };
$('#searchBox').oninput = render;
$('#langSel').onchange = e=>{ lang=e.target.value; localStorage.setItem('sitepulse-lang',lang); applyI18n(); loadScheduled(); };
$('#modeSel').onchange = e=>{ document.body.dataset.mode=e.target.value; localStorage.setItem('sitepulse-mode',e.target.value); render(); };
$('#fontSel').onchange = e=>{ document.documentElement.style.setProperty('--scale',e.target.value); localStorage.setItem('sitepulse-font',e.target.value); };

(async ()=>{
  document.body.dataset.mode = localStorage.getItem('sitepulse-mode') || 'general';
  $('#modeSel').value = document.body.dataset.mode;
  const fs = localStorage.getItem('sitepulse-font') || '1'; $('#fontSel').value=fs; document.documentElement.style.setProperty('--scale',fs);
  const saved = localStorage.getItem('sitepulse-monitors-v3');
  monitors = saved ? JSON.parse(saved) : await loadPreset();
  applyI18n(); renderNet(); await loadScheduled(); render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(()=>{});
})();
