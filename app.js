import { normalizeUrl, hostnameOf, slugId, parseIpList, matchExpected, parseDohAnswers, verdict, parseBatch, dedupeMonitors, sourcesAgree, uptimeStats, sparklinePoints, sanitizeMonitor, alertKind, encodeShare, decodeShare, REFERENCE_PACK, buildExportRecords, recordsToCsv } from './core.mjs?v=5';

const I18N = {
'zh-Hant':{title:'網站心跳',lang:'語言',mode:'模式',general:'一般',advanced:'進階',font:'字體',fontStd:'標準',fontBig:'大',fontXL:'特大',hero:'一堆網址，一眼睇晒有冇事',heroSub:'加入你自己嘅網址，查 DNS 解析到邊個 IP、係咪同預期對上、網站連唔連到。清單只存喺你部裝置，唔會上傳。',up:'正常',warn:'要留意',down:'出事',total:'全部',checkAll:'即時檢查全部',speak:'朗讀摘要',browserNote:'瀏覽器即時檢查：DNS 係真查詢；連線只係粗查有冇回應，準確狀態碼同關鍵字由定時檢查確認。',addTitle:'加入網址',fName:'名稱（可留空）',fUrl:'網址',fIps:'預期 IP（多個用逗號分隔，可留空）',fKeyword:'預期關鍵字（可留空）',fVariable:'CDN／Pages，IP 可以變',addBtn:'加入清單',batchTitle:'一次過加入一堆網址',batchHelp:'每行一個網址；或者：名稱,網址,預期IP,關鍵字',batchBtn:'批量加入',export:'匯出清單備份 monitors.json',import:'匯入 monitors.json',csv:'匯出結果 CSV',reset:'清空清單',localNote:'你喺呢頁改嘅清單只存喺呢部裝置。要定時監測新網址，匯出 monitors.json 放返入 GitHub 倉庫。',listTitle:'監測清單',search:'搜尋',empty:'清單係空。加入你自己嘅網址，資料只存喺呢部裝置，唔會上傳。',helpTitle:'點睇結果',helpUp:'正常：DNS 解析到、IP 對上（或未設定預期）、網站有回應。',helpWarn:'要留意：IP 同預期唔同、關鍵字搵唔到，或者回應好慢。CDN 站 IP 變係正常，記得剔「IP 可以變」。',helpDown:'出事：DNS 解析唔到，或者網站連唔到／回傳錯誤。',helpNote:'只監測自己擁有或獲授權嘅網站。定時檢查最密約 5 分鐘，GitHub 繁忙時可能延遲，唔好當即時警報系統用喺關鍵服務。',navOverview:'總覽',navAdd:'加入',navList:'清單',navHelp:'說明',footer:'冇廣告 · 開源 MIT · 清單預設只存裝置',notChecked:'未檢查',check:'即時檢查',remove:'移除',dns:'DNS 解析',ips:'IP',cname:'CNAME',expected:'預期 IP',match:'對上',mismatch:'唔對上',notSet:'未設定',variable:'IP 可變（CDN）',http:'連線',httpOk:'有回應（粗查）',httpFail:'冇回應',httpStatus:'狀態碼',ms:'回應',keyword:'關鍵字',kwOk:'搵到',kwFail:'搵唔到',lastRun:'定時檢查上次運行',noRun:'定時檢查未有紀錄，撳「即時檢查全部」先睇。',added:'已加入',batchDone:'批量加入完成',errors:'行有錯',checking:'檢查中…',summary:(u,w,d,t)=>`全部 ${t} 個網站，正常 ${u} 個，要留意 ${w} 個，出事 ${d} 個。`,records:'其他記錄',online:'已連上網，可以即時檢查。',offline:'而家冇網絡：清單照睇到，連返上網就會自動檢查。',notifyBtn:'開啟通知',notifyOn:'通知已開啟',notifyDenied:'通知權限被拒，頁面內提示照用',notifyNote:'連唔到線會喺頁面彈提示；開通知後，頁面開住時仲會出系統通知。頁面關閉後公開本地版唔會推送，關頁警報要用 fork 排程版 Issue 或將來 Worker 版。iPhone 主畫面 WebApp 開住或背景未被系統關閉時可彈提示；完全關閉後推送要有 Web Push 伺服器，公開本地版未有。',fStatus:'預期狀態碼（可留空）',fRedirect:'預期跳轉目標（可留空）',fIpv6:'檢查 IPv6（AAAA）',refPack:'一掣加入參考包（Quad9＋OpenDNS）',share:'分享清單連結／QR',shareLink:'分享連結（清單編碼喺連結入面，唔經伺服器）',shareCopied:'連結已複製。QR 由免費 CDN library 即時產生，唔加追蹤；離線或載入失敗就只用連結。',shareFail:'QR 載入唔到（可能離線），請用連結分享。',shareImport:n=>`有人分享咗 ${n} 個網站清單俾你。撳確定合併入你現有清單（唔會覆蓋），取消就唔匯入。`,cert:'SSL 證書到期',domain:'域名到期',daysLeft:d=>`仲有 ${d} 日`,unknown:'未知',srcDisagree:'DNS 來源不一致',srcAgree:'三來源一致',uptime:'可用率',noHistory:'未有足夠歷史',respTrend:'回應時間走勢',ipv6:'IPv6',toastDown:(n,why)=>`🔴 ${n} 連唔到線${why?'（'+why+'）':''}`,toastRecovered:n=>`🟢 ${n} 恢復正常`,toastWarn:n=>`🟡 ${n} 要留意`,toastOffline:'🟡 而家冇網絡，清單照睇到',toastOnline:'🟢 連返上網，自動檢查緊…',installTitle:'加到主畫面，似 App 咁用',installIos:'iPhone／iPad Safari：撳下面「分享」掣 →「加入主畫面」→「加入」。之後喺主畫面撳圖示全屏開啟。',installBtn:'安裝到主畫面',close:'關閉',condTitle:'使用條件／能力界線',condLink:'使用條件／能力界線（請先睇）',cond1:'連上網先做到即時 checking。冇網絡時只睇到清單同上次結果；連返上網會自動檢查。',cond2:'清單只存喺你自己部裝置，唔會上傳。清除瀏覽器資料會令清單冇咗，請定期匯出 monitors.json 備份。',cond3:'iPhone／iPad 用 Safari 撳「分享」→「加入主畫面」→「加入」，之後似 App 全屏開啟。首次開啟需要網絡，之後基本版面可離線睇。',cond4:'連唔到線會彈出提示；系統通知要你先撳「開啟通知」授權。頁面／WebApp 開住、或背景未被系統關閉先彈到；完全關閉後公開本地版唔會推送。關頁警報要用 fork 排程版（GitHub Issue）或將來 Worker 版。',cond5:'瀏覽器即時檢查嘅 HTTP 連線只係粗略判斷有冇回應；準確狀態碼同關鍵字以排程檢查為準。',cond6:'CDN／Cloudflare／GitHub Pages 等網站 IP 可以變，IP 同預期唔同唔一定係故障，記得剔「IP 可以變」。',cond7:'只可監測自己擁有或獲授權嘅網站。本工具唔做 port scan／Ping 掃描。',cond8:'DNS 查詢經 Cloudflare、Google、Quad9 公開 DNS-over-HTTPS 服務，你查嘅域名會送去呢啲服務。',cond9:'免費、開源、冇廣告。結果只供參考，唔保證即時警報；重要服務請用專業監測。',cond10:'本工具免費開源（MIT 授權），按「現況」提供，唔作任何保證。檢查結果只供參考，唔保證準確、即時或不中斷，唔可以取代專業監測或保安審計。',cond11:'你只可以監測自己擁有、或獲書面授權嘅網站。你對自己加入嘅網址同使用方式負全責，唔可以用本工具掃描、攻擊或滋擾第三方。',cond12:'因使用或無法使用本工具造成嘅損失，喺法律容許嘅範圍內，作者唔承擔責任。',cond13:'清單只存喺你部裝置，作者收唔到、亦唔儲存你嘅清單。DNS 查詢會送去 Cloudflare、Google、Quad9 公開服務，並受該等服務嘅條款約束。',cond14:'參考例子（例如 1.1.1.1、8.8.8.8、9.9.9.9）嘅名稱同商標屬各自擁有人。本站同佢哋無關，亦唔代表獲佢哋認可。',cond15:'作者可以隨時修改、暫停或終止公開站服務，唔另行保證持續提供。',cond16:'如果你唔同意以上條件，請勿使用本工具。',exportRecordsTitle:'匯出檢查記錄',exportScope:'匯出範圍',exportAll:'全部網站',exportCsv:'匯出記錄 CSV（Excel 開到）',exportJson:'匯出記錄 JSON',exportNote:'記錄檔案只喺你部裝置即時產生，唔經伺服器、唔會上傳。CSV 用嚟俾 Excel／試算表睇，JSON 用嚟俾程式再處理。',exportEmpty:'未有檢查記錄。先撳「即時檢查全部」，有結果先匯出到。',exportDone:n=>`已匯出 ${n} 條記錄。`,backupNote:'清單備份（monitors.json）只備份網站清單，唔包檢查記錄；要備份記錄請用上面匯出記錄。',legalNote:'本頁唔構成法律意見。'},
'zh-Hans':{title:'网站心跳',lang:'语言',mode:'模式',general:'一般',advanced:'进阶',font:'字体',fontStd:'标准',fontBig:'大',fontXL:'特大',hero:'一堆网址，一眼看清有没有事',heroSub:'加入你自己的网址，查 DNS 解析到哪个 IP、是否与预期对上、网站连不连到。清单只存在你的装置，不会上传。',up:'正常',warn:'要留意',down:'出事',total:'全部',checkAll:'即时检查全部',speak:'朗读摘要',browserNote:'浏览器即时检查：DNS 是真查询；连线只是粗查有没有回应，准确状态码和关键字由定时检查确认。',addTitle:'加入网址',fName:'名称（可留空）',fUrl:'网址',fIps:'预期 IP（多个用逗号分隔，可留空）',fKeyword:'预期关键字（可留空）',fVariable:'CDN／Pages，IP 可以变',addBtn:'加入清单',batchTitle:'一次过加入一堆网址',batchHelp:'每行一个网址；或者：名称,网址,预期IP,关键字',batchBtn:'批量加入',export:'导出清单备份 monitors.json',import:'导入 monitors.json',csv:'导出结果 CSV',reset:'清空清单',localNote:'你在这页改的清单只存在这部装置。要定时监测新网址，导出 monitors.json 放回 GitHub 仓库。',listTitle:'监测清单',search:'搜寻',empty:'清单是空。加入你自己的网址，资料只存在这部装置，不会上传。',helpTitle:'怎样看结果',helpUp:'正常：DNS 解析到、IP 对上（或未设定预期）、网站有回应。',helpWarn:'要留意：IP 与预期不同、关键字找不到，或者回应很慢。CDN 站 IP 变是正常，记得勾「IP 可以变」。',helpDown:'出事：DNS 解析不到，或者网站连不到／回传错误。',helpNote:'只监测自己拥有或获授权的网站。定时检查最密约 5 分钟，GitHub 繁忙时可能延迟，不要当即时警报系统用在关键服务。',navOverview:'总览',navAdd:'加入',navList:'清单',navHelp:'说明',footer:'无广告 · 开源 MIT · 清单预设只存装置',notChecked:'未检查',check:'即时检查',remove:'移除',dns:'DNS 解析',ips:'IP',cname:'CNAME',expected:'预期 IP',match:'对上',mismatch:'不对上',notSet:'未设定',variable:'IP 可变（CDN）',http:'连线',httpOk:'有回应（粗查）',httpFail:'没回应',httpStatus:'状态码',ms:'回应',keyword:'关键字',kwOk:'找到',kwFail:'找不到',lastRun:'定时检查上次运行',noRun:'定时检查未有纪录，按「即时检查全部」先看。',added:'已加入',batchDone:'批量加入完成',errors:'行有错',checking:'检查中…',summary:(u,w,d,t)=>`全部 ${t} 个网站，正常 ${u} 个，要留意 ${w} 个，出事 ${d} 个。`,records:'其他记录',online:'已连上网，可以即时检查。',offline:'现在没网络：清单照看到，连回上网就会自动检查。',notifyBtn:'开启通知',notifyOn:'通知已开启',notifyDenied:'通知权限被拒，页面内提示照用',notifyNote:'连不到线会在页面弹提示；开通知后，页面开着时还会出系统通知。页面关闭后公开本地版不会推送，关页警报要用 fork 排程版 Issue 或将来 Worker 版。iPhone 主画面 WebApp 开着或背景未被系统关闭时可弹提示；完全关闭后推送要有 Web Push 服务器，公开本地版未有。',fStatus:'预期状态码（可留空）',fRedirect:'预期跳转目标（可留空）',fIpv6:'检查 IPv6（AAAA）',refPack:'一键加入参考包（Quad9＋OpenDNS）',share:'分享清单链接／QR',shareLink:'分享链接（清单编码在链接里面，不经服务器）',shareCopied:'链接已复制。QR 由免费 CDN library 即时产生，不加追踪；离线或载入失败就只用链接。',shareFail:'QR 载入不到（可能离线），请用链接分享。',shareImport:n=>`有人分享了 ${n} 个网站清单给你。按确定合并入你现有清单（不会覆盖），取消就不导入。`,cert:'SSL 证书到期',domain:'域名到期',daysLeft:d=>`还有 ${d} 日`,unknown:'未知',srcDisagree:'DNS 来源不一致',srcAgree:'三来源一致',uptime:'可用率',noHistory:'未有足够历史',respTrend:'回应时间走势',ipv6:'IPv6',toastDown:(n,why)=>`🔴 ${n} 连不到线${why?'（'+why+'）':''}`,toastRecovered:n=>`🟢 ${n} 恢复正常`,toastWarn:n=>`🟡 ${n} 要留意`,toastOffline:'🟡 现在没网络，清单照看到',toastOnline:'🟢 连回上网，自动检查中…',installTitle:'加到主画面，像 App 咁用',installIos:'iPhone／iPad Safari：按下面「分享」按钮 →「加入主画面」→「加入」。之后在主画面按图示全屏开启。',installBtn:'安装到主画面',close:'关闭',condTitle:'使用条件／能力界线',condLink:'使用条件／能力界线（请先看）',cond1:'连上网才做到即时 checking。没网络时只看到清单和上次结果；连回上网会自动检查。',cond2:'清单只存在你自己的装置，不会上传。清除浏览器资料会令清单不见，请定期导出 monitors.json 备份。',cond3:'iPhone／iPad 用 Safari 按「分享」→「加入主画面」→「加入」，之后像 App 全屏开启。首次开启需要网络，之后基本版面可离线看。',cond4:'连不到线会弹出提示；系统通知要你先按「开启通知」授权。页面／WebApp 开着、或背景未被系统关闭才弹到；完全关闭后公开本地版不会推送。关页警报要用 fork 排程版（GitHub Issue）或将来 Worker 版。',cond5:'浏览器即时检查的 HTTP 连线只是粗略判断有没有回应；准确状态码和关键字以排程检查为准。',cond6:'CDN／Cloudflare／GitHub Pages 等网站 IP 可以变，IP 与预期不同不一定是故障，记得勾「IP 可以变」。',cond7:'只可监测自己拥有或获授权的网站。本工具不做 port scan／Ping 扫描。',cond8:'DNS 查询经 Cloudflare、Google、Quad9 公开 DNS-over-HTTPS 服务，你查的域名会送去这些服务。',cond9:'免费、开源、无广告。结果只供参考，不保证即时警报；重要服务请用专业监测。',cond10:'本工具免费开源（MIT 授权），按「现况」提供，不作任何保证。检查结果只供参考，不保证准确、即时或不中断，不可以取代专业监测或保安审计。',cond11:'你只可以监测自己拥有、或获书面授权的网站。你对自己加入的网址和使用方式负全责，不可以用本工具扫描、攻击或滋扰第三方。',cond12:'因使用或无法使用本工具造成的损失，在法律容许的范围内，作者不承担责任。',cond13:'清单只存在你的装置，作者收不到、也不储存你的清单。DNS 查询会送去 Cloudflare、Google、Quad9 公开服务，并受该等服务的条款约束。',cond14:'参考例子（例如 1.1.1.1、8.8.8.8、9.9.9.9）的名称和商标属各自拥有人。本站与他们无关，也不代表获他们认可。',cond15:'作者可以随时修改、暂停或终止公开站服务，不另行保证持续提供。',cond16:'如果你不同意以上条件，请勿使用本工具。',exportRecordsTitle:'导出检查记录',exportScope:'导出范围',exportAll:'全部网站',exportCsv:'导出记录 CSV（Excel 可开）',exportJson:'导出记录 JSON',exportNote:'记录档案只在你的装置即时产生，不经服务器、不会上传。CSV 给 Excel／试算表看，JSON 给程式再处理。',exportEmpty:'未有检查记录。先按「即时检查全部」，有结果才导出到。',exportDone:n=>`已导出 ${n} 条记录。`,backupNote:'清单备份（monitors.json）只备份网站清单，不包检查记录；要备份记录请用上面导出记录。',legalNote:'本页不构成法律意见。'},
en:{title:'SitePulse HK',lang:'Language',mode:'Mode',general:'General',advanced:'Advanced',font:'Text',fontStd:'Standard',fontBig:'Large',fontXL:'Extra large',hero:'Many sites, one glance',heroSub:'Add your own sites and check which IP DNS resolves to, whether it matches what you expect, and whether the site responds. Your list stays on your device and is never uploaded.',up:'Up',warn:'Warning',down:'Down',total:'Total',checkAll:'Check all now',speak:'Read summary',browserNote:'Instant browser check: DNS is a real lookup; connectivity is a rough response test. Exact status codes and keywords are confirmed by the scheduled checker.',addTitle:'Add a site',fName:'Name (optional)',fUrl:'URL',fIps:'Expected IPs (comma separated, optional)',fKeyword:'Expected keyword (optional)',fVariable:'CDN / Pages, IP may change',addBtn:'Add to list',batchTitle:'Add many URLs at once',batchHelp:'One URL per line, or: name,url,expectedIP,keyword',batchBtn:'Add all',export:'Export list backup monitors.json',import:'Import monitors.json',csv:'Export results CSV',reset:'Clear list',localNote:'Changes on this page stay on this device. To schedule-check new sites, export monitors.json back into the GitHub repository.',listTitle:'Monitor list',search:'Search',empty:'The list is empty. Add your own sites — data stays on this device and is never uploaded.',helpTitle:'Reading results',helpUp:'Up: DNS resolves, IP matches (or no expectation set), site responds.',helpWarn:'Warning: IP differs from expected, keyword missing, or slow response. CDN IPs change normally — tick “IP may change”.',helpDown:'Down: DNS fails, or the site cannot be reached / returns an error.',helpNote:'Only monitor sites you own or are authorised to check. Scheduled checks run at most about every 5 minutes and may be delayed when GitHub is busy; do not rely on this as a real-time alarm for critical services.',navOverview:'Overview',navAdd:'Add',navList:'List',navHelp:'Help',footer:'No ads · Open source MIT · List stays on your device by default',notChecked:'Not checked',check:'Check now',remove:'Remove',dns:'DNS',ips:'IPs',cname:'CNAME',expected:'Expected IP',match:'Match',mismatch:'Mismatch',notSet:'Not set',variable:'IP may change (CDN)',http:'Connection',httpOk:'Responded (rough check)',httpFail:'No response',httpStatus:'Status',ms:'Response',keyword:'Keyword',kwOk:'Found',kwFail:'Missing',lastRun:'Last scheduled run',noRun:'No scheduled run yet. Tap “Check all now”.',added:'Added',batchDone:'Batch add done',errors:'lines with errors',checking:'Checking…',summary:(u,w,d,t)=>`${t} sites: ${u} up, ${w} warning, ${d} down.`,records:'Other records',online:'Online — instant checks are available.',offline:'You are offline: your list still works, and checks will run automatically when you reconnect.',notifyBtn:'Enable notifications',notifyOn:'Notifications on',notifyDenied:'Notification permission denied; in-page alerts still work',notifyNote:'When a site cannot be reached, an in-page alert pops up; with notifications enabled you also get a system notification while the page is open. The public local version does not push after the page is closed — for closed-page alerts use the fork scheduled Issue version or a future Worker version. On iPhone, the home-screen WebApp can alert while open or still alive in the background; push after it is fully closed needs a Web Push server, which the public local version does not have.',fStatus:'Expected status code (optional)',fRedirect:'Expected redirect target (optional)',fIpv6:'Check IPv6 (AAAA)',refPack:'Add reference pack (Quad9 + OpenDNS)',share:'Share list link / QR',shareLink:'Share link (list is encoded in the link, no server involved)',shareCopied:'Link copied. The QR is generated live by a free CDN library with no tracking; offline or on load failure, use the link only.',shareFail:'QR could not load (maybe offline). Please share the link.',shareImport:n=>`Someone shared a list of ${n} sites with you. OK merges it into your current list (no overwrite); Cancel skips the import.`,cert:'SSL certificate expiry',domain:'Domain expiry',daysLeft:d=>`${d} days left`,unknown:'Unknown',srcDisagree:'DNS sources disagree',srcAgree:'All 3 sources agree',uptime:'Uptime',noHistory:'Not enough history yet',respTrend:'Response time trend',ipv6:'IPv6',toastDown:(n,why)=>`🔴 ${n} cannot be reached${why?' ('+why+')':''}`,toastRecovered:n=>`🟢 ${n} is back up`,toastWarn:n=>`🟡 ${n} needs attention`,toastOffline:'🟡 You are offline; your list still works',toastOnline:'🟢 Back online, checking automatically…',installTitle:'Add to home screen, use it like an app',installIos:'iPhone/iPad Safari: tap Share → “Add to Home Screen” → “Add”. Then open it full-screen from the home-screen icon.',installBtn:'Install to home screen',close:'Close',condTitle:'Conditions of use / capability limits',condLink:'Conditions of use / capability limits (please read)',cond1:'Instant checking needs an internet connection. Offline you can only see your list and last results; checks run automatically when you reconnect.',cond2:'Your list stays on your own device and is never uploaded. Clearing browser data deletes it — export monitors.json regularly as a backup.',cond3:'On iPhone/iPad Safari: tap Share → “Add to Home Screen” → “Add”, then open it full-screen like an app. First open needs network; afterwards the basic shell works offline.',cond4:'Unreachable sites pop up an alert; system notifications need you to tap “Enable notifications” first. Alerts only appear while the page/WebApp is open or still alive in the background; the public local version does not push after it is fully closed. For closed-page alerts use the fork scheduled version (GitHub Issue) or a future Worker version.',cond5:'The browser instant HTTP check is only a rough “did it respond” test; exact status codes and keywords come from the scheduled checker.',cond6:'CDN / Cloudflare / GitHub Pages sites may change IPs; a different IP is not necessarily a failure — tick “IP may change”.',cond7:'Only monitor sites you own or are authorised to check. This tool does no port scanning or Ping scanning.',cond8:'DNS lookups go through the public Cloudflare, Google and Quad9 DNS-over-HTTPS services; the domain names you check are sent to them.',cond9:'Free, open source, no ads. Results are for reference only with no guaranteed real-time alarm; use professional monitoring for critical services.',cond10:'This tool is free and open source (MIT licence), provided “as is” without any warranty. Results are for reference only and are not guaranteed accurate, timely or uninterrupted; they do not replace professional monitoring or a security audit.',cond11:'You may only monitor sites you own or have written authorisation to check. You are fully responsible for the URLs you add and how you use the tool; you must not use it to scan, attack or harass third parties.',cond12:'To the extent permitted by law, the author is not liable for losses arising from using, or being unable to use, this tool.',cond13:'Your list stays on your device; the author does not receive or store it. DNS lookups are sent to the public Cloudflare, Google and Quad9 services and are subject to their terms.',cond14:'Reference examples (such as 1.1.1.1, 8.8.8.8 and 9.9.9.9) and their names and trademarks belong to their respective owners. This site is not affiliated with or endorsed by them.',cond15:'The author may modify, suspend or discontinue the public site at any time, with no guarantee of continued availability.',cond16:'If you do not agree with these conditions, please do not use this tool.',exportRecordsTitle:'Export check records',exportScope:'Export scope',exportAll:'All sites',exportCsv:'Export records CSV (opens in Excel)',exportJson:'Export records JSON',exportNote:'The record file is generated on your device only — no server involved, nothing uploaded. CSV is for Excel/spreadsheets; JSON is for further processing.',exportEmpty:'No check records yet. Tap “Check all now” first, then export.',exportDone:n=>`Exported ${n} records.`,backupNote:'The list backup (monitors.json) backs up your site list only, not check records. Use Export records above for records.',legalNote:'This page is not legal advice.'}
};
const $ = s => document.querySelector(s);
let lang = localStorage.getItem('sitepulse-lang') || 'zh-Hant';
let monitors = [], results = {}, scheduled = {};
const t = k => (I18N[lang] && I18N[lang][k]) || I18N['zh-Hant'][k] || k;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let localHistory = [], schedHistory = [], prevStatus = {};
try { localHistory = JSON.parse(localStorage.getItem('sitepulse-history-v1') || '[]'); } catch {}
function recordHistory(m, r){
  const cutoff = Date.now() - 30*864e5;
  const entry = {at:r.checkedAt || new Date().toISOString(), id:m.id, name:m.name, url:m.url, status:r.status,
    ips:r.ips || [], expectedIps:m.expectedIps || [], ipMatch:r.ipMatch || '', ms:r.ms ?? null, error:r.error || ''};
  localHistory = [...localHistory.filter(h => Date.parse(h.at) > cutoff), entry].slice(-5000);
  try { localStorage.setItem('sitepulse-history-v1', JSON.stringify(localHistory)); } catch {}
}
function toast(msg, kind='warn'){
  const box = $('#toasts'); if (!box) return;
  if ([...box.children].some(el => el.dataset.msg === msg)) return; // no duplicate spam
  const el = document.createElement('div');
  el.className = 'toast ' + kind; el.dataset.msg = msg; el.setAttribute('role','alert');
  el.innerHTML = `<span>${esc(msg)}<br><small>${esc(new Date().toLocaleTimeString())}</small></span>`;
  const b = document.createElement('button'); b.textContent = '✕'; b.setAttribute('aria-label', t('close'));
  b.onclick = () => el.remove(); el.appendChild(b); box.appendChild(el);
  setTimeout(() => el.remove(), 10000);
}
function notifyTransition(m, next, why){
  const kind = alertKind(prevStatus[m.id], next);
  prevStatus[m.id] = next;
  if (!kind) return;
  const msg = kind === 'down' ? t('toastDown')(m.name, why) : kind === 'recovered' ? t('toastRecovered')(m.name) : t('toastWarn')(m.name);
  toast(msg, kind === 'recovered' ? 'up' : kind);
  if ((kind === 'down' || kind === 'recovered') && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification('SitePulse HK', { body: msg, tag: 'sitepulse-' + m.id }); } catch {}
  }
}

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
    (j.results||[]).forEach(x => { scheduled[x.id] = x; if (!(x.id in prevStatus)) prevStatus[x.id] = x.status; });
    $('#lastRun').textContent = j.generatedAt ? `${t('lastRun')}：${new Date(j.generatedAt).toLocaleString()}` : t('noRun');
  } catch { $('#lastRun').textContent = t('noRun'); }
  try { const r = await fetch('data/history.json', {cache:'no-store'}); schedHistory = await r.json(); } catch { schedHistory = []; }
}
function renderNet(){ const el=$('#netStatus'); if(el) el.textContent = navigator.onLine ? '🟢 '+t('online') : '🟡 '+t('offline'); }
window.addEventListener('online', async ()=>{ renderNet(); toast(t('toastOnline'), 'up'); for (const m of monitors) await checkOne(m); });
window.addEventListener('offline', ()=>{ renderNet(); toast(t('toastOffline'), 'warn'); });
function statusOf(m){ return (results[m.id] || scheduled[m.id] || {}).status || ''; }
function render(){
  const q = ($('#searchBox').value || '').toLowerCase();
  const list = monitors.filter(m => !q || (m.name+' '+m.url+' '+(m.group||'')).toLowerCase().includes(q));
  $('#emptyMsg').hidden = monitors.length > 0;
  let u=0,w=0,d=0;
  monitors.forEach(m=>{ const s=statusOf(m); if(s==='up')u++; else if(s==='warn')w++; else if(s==='down')d++; });
  const scope=$('#exportScope'); if(scope){ const cur=scope.value; scope.innerHTML=`<option value="">${esc(t('exportAll'))}</option>`+monitors.map(m=>`<option value="${esc(m.id)}">${esc(m.name)}</option>`).join(''); scope.value=[...scope.options].some(o=>o.value===cur)?cur:''; }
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
    if (r.sourcesAgree === false) rows.push([t('dns'), '⚠ ' + t('srcDisagree')]);
    else if (r.sourcesAgree === true && adv) rows.push([t('dns'), t('srcAgree')]);
    if (r.certDaysLeft != null) rows.push([t('cert'), `${t('daysLeft')(r.certDaysLeft)}（${String(r.certExpiresAt||'').slice(0,10)}）`]);
    if (r.domainDaysLeft != null) rows.push([t('domain'), `${t('daysLeft')(r.domainDaysLeft)}（${String(r.domainExpiresAt||'').slice(0,10)}）`]);
    if (m.checkIpv6) rows.push([t('ipv6'), (r.ipv6||[]).join(', ') || (r.ipv6Ok === false ? '⚠ AAAA ' + t('kwFail') : '—')]);
    if (m.expectedStatus != null) rows.push([t('httpStatus'), `${m.expectedStatus}` + (r.statusOk === false ? ` ⚠ ${r.httpStatus ?? '—'}` : '')]);
    if (m.expectedRedirect) rows.push(['↪', m.expectedRedirect + (r.redirectOk === false ? ' ⚠ ' + (r.finalUrl||'') : '')]);
    const hist = [...schedHistory, ...localHistory].filter(h => h.id === m.id);
    const st = uptimeStats(hist);
    const pct = x => x.pct == null ? '—' : x.pct + '%';
    rows.push([t('uptime'), hist.length ? `24h ${pct(st.h24)} · 7d ${pct(st.d7)} · 30d ${pct(st.d30)}` : t('noHistory')]);
    if (r.checkedAt) rows.push([t('lastRun'), new Date(r.checkedAt).toLocaleString()]);
    if (r.error) rows.push(['⚠', r.error]);
    return `<article class="site ${esc(r.status||'')}">
      <h3>${esc(m.name)} <span class="badge ${esc(r.status||'')}">${r.status ? t(r.status) : t('notChecked')}</span></h3>
      <a class="url" href="${esc(m.url)}" target="_blank" rel="noopener noreferrer">${esc(m.url)}</a>
      ${m.group?`<div class="muted">${esc(m.group)}</div>`:''}
      <dl class="kv">${rows.map(([k,v,x])=>`<dt>${esc(k)}</dt><dd>${esc(v)}${x?` <strong>(${esc(x)})</strong>`:''}</dd>`).join('')}</dl>
      ${(()=>{ const pts = sparklinePoints([...schedHistory, ...localHistory].filter(h=>h.id===m.id).slice(-40).map(h=>h.ms));
        return pts ? `<svg class="spark" viewBox="0 0 120 28" role="img" aria-label="${esc(t('respTrend'))}"><polyline points="${pts}"/></svg>` : ''; })()}
      <div class="row"><button data-check="${esc(m.id)}">${t('check')}</button><button data-remove="${esc(m.id)}">${t('remove')}</button></div>
    </article>`;
  }).join('');
  document.querySelectorAll('[data-check]').forEach(b=>b.onclick=()=>checkOne(monitors.find(m=>m.id===b.dataset.check)));
  document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{ monitors=monitors.filter(m=>m.id!==b.dataset.remove); save(); render(); });
}
async function doh(host, type){
  const urls = [
    `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(host)}&type=${type}`,
    `https://dns.google/resolve?name=${encodeURIComponent(host)}&type=${type}`,
    `https://dns.quad9.net/dns-query?name=${encodeURIComponent(host)}&type=${type}`];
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
  let agree = null;
  for (const ty of types){ const outs = await doh(host, ty);
    const pick = outs.find(o => o?.records?.length) || outs[0];
    dns[ty] = pick ? pick.records.map(r=>r.data) : [];
    dns[ty+'_status'] = pick ? pick.status : null;
    if (ty === 'A') agree = sourcesAgree(outs.map(o => o ? o.records.map(r=>r.data) : null));
  }
  const ips = [...dns.A, ...dns.AAAA];
  const dnsOk = ips.length>0 || dns.CNAME.length>0;
  const ipMatch = matchExpected(ips, m.expectedIps, m.ipVariable);
  let httpOk=false, ms=null; const t0=performance.now();
  try { await fetch(m.url, {mode:'no-cors', cache:'no-store'}); httpOk=true; } catch { httpOk=false; }
  ms = Math.round(performance.now()-t0);
  const ipv6Ok = m.checkIpv6 ? dns.AAAA.length > 0 : undefined;
  results[m.id] = { id:m.id, status:verdict({dnsOk, ipMatch, httpOk, ms, sourcesAgree:agree, ipv6Ok}), ips, ipv6:dns.AAAA, ipv6Ok: ipv6Ok ?? null,
    sourcesAgree:agree, cname:dns.CNAME[0]||'', ipMatch, httpOk, ms,
    records: adv?{NS:dns.NS,MX:dns.MX,TXT:dns.TXT}:undefined, checkedAt:new Date().toISOString(),
    error: dnsOk?'':('DNS: '+(dns.A_status===3?'NXDOMAIN':dns.A_status===2?'SERVFAIL':'no answer')) };
  recordHistory(m, results[m.id]);
  try { localStorage.setItem('sitepulse-results-v1', JSON.stringify(results)); } catch {}
  notifyTransition(m, results[m.id].status, results[m.id].error || (httpOk ? '' : t('httpFail')));
  render();
}
function download(name, text, type='application/json'){
  const a=document.createElement('a'); a.href=URL.createObjectURL(new Blob([text],{type})); a.download=name; a.click(); setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
$('#addForm').onsubmit = e=>{ e.preventDefault();
  try { const url=normalizeUrl($('#fUrl').value); const name=$('#fName').value.trim()||hostnameOf(url);
    monitors = dedupeMonitors([...monitors, sanitizeMonitor({id:slugId(name,url), name, url, group:'', expectedIps:parseIpList($('#fIps').value), expectedCname:'', keyword:$('#fKeyword').value.trim(), ipVariable:$('#fVariable').checked, enabled:true, expectedStatus:$('#fStatus').value, expectedRedirect:$('#fRedirect').value.trim(), checkIpv6:$('#fIpv6').checked})]);
    save(); e.target.reset(); render();
  } catch(err){ alert(err.message); } };
$('#batchBtn').onclick = ()=>{ const {monitors:added, errors}=parseBatch($('#batchText').value);
  monitors=dedupeMonitors([...monitors,...added]); save(); render();
  $('#batchMsg').textContent = `${t('batchDone')}：+${added.length}` + (errors.length?`，${errors.length} ${t('errors')}（${errors.map(e=>e.line).join(', ')}）`:''); };
$('#checkAllBtn').onclick = async ()=>{ for (const m of monitors) await checkOne(m); };
$('#speakBtn').onclick = ()=>{ const s=t('summary')(+$('#cUp').textContent,+$('#cWarn').textContent,+$('#cDown').textContent,monitors.length);
  const u=new SpeechSynthesisUtterance(s); u.lang = lang==='en'?'en-US':(lang==='zh-Hans'?'zh-CN':'zh-HK'); speechSynthesis.cancel(); speechSynthesis.speak(u); };
$('#exportBtn').onclick = ()=>download('monitors.json', JSON.stringify({version:1,monitors},null,2));
function exportRecords(kind){
  const records = buildExportRecords({monitors, history:[...schedHistory, ...localHistory], results, scheduled, filterId:$('#exportScope').value});
  if (!records.length){ $('#exportMsg').textContent = t('exportEmpty'); toast(t('exportEmpty')); return; }
  const stamp = new Date().toISOString().slice(0,10);
  if (kind === 'csv') download(`sitepulse-records-${stamp}.csv`, recordsToCsv(records), 'text/csv;charset=utf-8');
  else download(`sitepulse-records-${stamp}.json`, JSON.stringify({exportedAt:new Date().toISOString(), count:records.length, records}, null, 2));
  $('#exportMsg').textContent = t('exportDone')(records.length);
}
$('#exportCsvBtn').onclick = ()=>exportRecords('csv');
$('#exportJsonBtn').onclick = ()=>exportRecords('json');
$('#importFile').onchange = async e=>{ const f=e.target.files[0]; if(!f)return;
  try{ const j=JSON.parse(await f.text()); monitors=dedupeMonitors(j.monitors||j); save(); render(); }catch(err){ alert(err.message); } };
$('#resetBtn').onclick = async ()=>{ monitors=await loadPreset(); save(); render(); };
$('#searchBox').oninput = render;
$('#langSel').onchange = e=>{ lang=e.target.value; localStorage.setItem('sitepulse-lang',lang); applyI18n(); loadScheduled(); };
$('#modeSel').onchange = e=>{ document.body.dataset.mode=e.target.value; localStorage.setItem('sitepulse-mode',e.target.value); render(); };
$('#fontSel').onchange = e=>{ document.documentElement.style.setProperty('--scale',e.target.value); localStorage.setItem('sitepulse-font',e.target.value); };

$('#notifyBtn').onclick = async ()=>{
  if (!('Notification' in window)) { toast(t('notifyDenied')); return; }
  const p = await Notification.requestPermission(); // only from this user gesture
  toast(p === 'granted' ? t('notifyOn') : t('notifyDenied'), p === 'granted' ? 'up' : 'warn');
};
$('#refPackBtn').onclick = ()=>{ monitors = dedupeMonitors([...monitors, ...REFERENCE_PACK.map(sanitizeMonitor)]); save(); render(); };
$('#shareBtn').onclick = async ()=>{
  const url = location.origin + location.pathname + '#share=' + encodeShare(monitors);
  $('#shareBox').hidden = false; $('#shareUrl').value = url;
  try { await navigator.clipboard.writeText(url); } catch {}
  $('#shareMsg').textContent = t('shareCopied');
  // QR via free CDN library, loaded only on demand; no tracking. Offline -> link only.
  try {
    if (!window.QRCode) await new Promise((res, rej) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js';
      sc.onload = res; sc.onerror = rej; document.head.appendChild(sc);
    });
    await window.QRCode.toCanvas($('#shareQr'), url, { width: 180, margin: 1 });
  } catch { $('#shareMsg').textContent = t('shareFail'); }
};
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); deferredInstall = e; const b = $('#installBtn'); if (b) b.hidden = false; });
const installBtnEl = $('#installBtn');
if (installBtnEl) installBtnEl.onclick = async ()=>{ if (!deferredInstall) return; deferredInstall.prompt(); await deferredInstall.userChoice; deferredInstall = null; installBtnEl.hidden = true; };
function setupInstallGuide(){
  const standalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  const guide = $('#installGuide'); if (guide) guide.hidden = standalone;
}

(async ()=>{
  document.body.dataset.mode = localStorage.getItem('sitepulse-mode') || 'general';
  $('#modeSel').value = document.body.dataset.mode;
  const fs = localStorage.getItem('sitepulse-font') || '1'; $('#fontSel').value=fs; document.documentElement.style.setProperty('--scale',fs);
  const saved = localStorage.getItem('sitepulse-monitors-v3');
  monitors = saved ? JSON.parse(saved).map(m => { try { return sanitizeMonitor(m); } catch { return m; } }) : await loadPreset();
  if (location.hash.startsWith('#share=')) {
    try { const shared = decodeShare(location.hash.slice(7));
      if (shared.length && confirm(t('shareImport')(shared.length))) { monitors = dedupeMonitors([...monitors, ...shared]); save(); }
    } catch {}
    history.replaceState(null, '', location.pathname + location.search);
  }
  try { results = JSON.parse(localStorage.getItem('sitepulse-results-v1') || '{}');
    Object.values(results).forEach(r => { if (r.id && r.status) prevStatus[r.id] = r.status; }); } catch {}
  applyI18n(); renderNet(); setupInstallGuide(); await loadScheduled(); render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
