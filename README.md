# 網站心跳 SitePulse HK

批量檢查一堆網址：DNS 解析到邊個 IP、係咪同預期 IP 對上、網站連唔連到、頁面有冇預期關鍵字。
定時監測用 GitHub Actions（借 Upptime 模式，檢查器自己寫），唔使伺服器。冇廣告、開源、免費任何人可用。

Bulk-check many URLs: which IP DNS resolves to, whether it matches your expected IP,
whether the site responds, and whether the page contains an expected keyword.
Scheduled checks run on GitHub Actions — no server needed. No ads, open source, free for everyone.

## 點用 / How it works
公開版係本地 WebApp：任何人開網頁加入自己網址，清單只存自己裝置，唔會上傳，亦冇預載任何人嘅網站。

想用定時監測（自己 fork 倉庫）：
1. 編輯 `monitors.json` 加入你自己擁有或獲授權嘅網站（名稱、網址、預期 IP、關鍵字）。
   CDN／GitHub Pages／Cloudflare 站 IP 會變，設 `"ipVariable": true`，唔好填死 IP。
2. GitHub Actions 每 5 分鐘左右跑 `scripts/check.mjs`：Cloudflare＋Google＋Quad9 三來源 DNS-over-HTTPS（來源不一致會標示） 查 A／AAAA／CNAME，
   再查 HTTP 狀態（可設預期狀態碼／跳轉目標／IPv6）、SSL 證書同域名到期（≤30 日警告）、關鍵字，結果寫入 `data/status.json` 同 `data/history.json`（保留 30 日）。
3. 有網站 down 會自動開 GitHub Issue 警報，全部恢復自動關閉（記得開倉庫通知）。
4. GitHub Pages 開啟後，`index.html` 就係狀態頁：紅黃綠總覽、即時 DNS 檢查、批量加入、匯入匯出。
   頁面改嘅清單只存裝置；要定時監測新站，匯出 `monitors.json` 放返入倉庫。

## 判定 / Verdicts
- 🟢 正常 up：DNS 解析到、IP 對上（或未設定預期）、HTTP 正常、關鍵字搵到。
- 🟡 要留意 warn：IP 同預期唔同、關鍵字搵唔到、或回應超過 3 秒。
- 🔴 出事 down：DNS 解析唔到、連唔到、或 HTTP 4xx／5xx。

## 界線 / Limits（誠實標示）
- GitHub Actions 排程最密約 5 分鐘，繁忙時可延遲甚至被丟棄，唔係即時警報系統。
- 公開倉庫先免費跑足排程；監測清單同歷史會公開，唔好放入私人內部網址。
- 只准 http／https 嘅 80／443 port，封鎖私人／保留 IP 同內網跳轉（防 SSRF），唔做 port scan。
- 瀏覽器即時檢查嘅連線只係粗查，準確狀態碼以定時檢查為準。
- 名稱係工作名，商標／域名／社交未正式查冊。

## 本地測試 / Local test
```bash
node --test tests/
python3 -m http.server 8000   # then open http://localhost:8000
node scripts/check.mjs        # run one scheduled check locally (writes data/)
```

## 授權 / License
MIT. 參考模式：Upptime（MIT）、Uptime Kuma（MIT）、Gatus（Apache-2.0）——借模式唔抄碼。

## 使用條件／能力界線 / Conditions of use（v0.3）
1. 連上網先做到即時 checking；冇網絡只睇到清單同上次結果，連返上網自動檢查。
2. 清單只存自己裝置、唔上傳；清除瀏覽器資料會冇咗，請匯出 `monitors.json` 備份。
3. iPhone／iPad Safari「分享」→「加入主畫面」→「加入」全屏 WebApp；首次開啟需要網絡。
4. 連唔到線彈提示／通知只喺頁面或 WebApp 開住、或背景未被系統關閉時有效；完全關閉後公開本地版唔會推送，關頁警報要用 fork 排程版 Issue 或將來 Worker 版。
5. 瀏覽器即時 HTTP 檢查係粗略判斷，準確狀態碼／關鍵字以排程檢查為準。
6. CDN／Cloudflare／GitHub Pages IP 可以變，IP 唔同唔一定故障。
7. 只可監測自己擁有或獲授權嘅網站；唔做 port scan／Ping 掃描。
8. DNS 查詢經 Cloudflare／Google／Quad9 公開 DoH，查詢域名會送去呢啲服務。
9. 免費開源冇廣告；結果只供參考，唔保證即時警報。

### 保障條款
- 本工具免費開源（MIT）、按「現況」提供、唔作任何保證；結果只供參考，唔保證準確、即時或不中斷，唔可取代專業監測／保安審計。
- 用戶只可監測自己擁有或獲書面授權嘅網站，對自己加入嘅網址同使用方式負全責，唔可用作掃描、攻擊或滋擾第三方。
- 因使用或無法使用本工具造成嘅損失，喺法律容許範圍內作者唔承擔責任。
- 清單只存用戶裝置，作者收唔到亦唔儲存；DNS 查詢送去 Cloudflare／Google／Quad9 公開服務，受該等服務條款約束。
- 參考例子 1.1.1.1／8.8.8.8／9.9.9.9 等名稱同商標屬各自擁有人，本站同佢哋無關、唔代表獲認可。
- 作者可隨時修改、暫停或終止公開站服務。
- 如唔同意條件請勿使用。本頁唔構成法律意見。

EN summary: Instant checks need internet; your list stays on your device (export to back up);
add to iPhone home screen via Safari Share → Add to Home Screen (first open needs network);
alerts/notifications only work while the page/WebApp is open or alive in the background — no push
after full close in the public local version; browser HTTP checks are rough, scheduled checks are
authoritative; CDN IPs may change; only monitor sites you own or are authorised to check, no port/Ping
scanning; DNS lookups go to Cloudflare/Google/Quad9 public DoH; free, open source (MIT, as-is, no
warranty), no ads, results for reference only. You are responsible for URLs you add; liability is
excluded to the extent permitted by law; reference names/trademarks belong to their owners and imply
no endorsement; the public site may change or stop at any time; if you disagree, do not use it.
This is not legal advice.

## 匯出記錄 Export records

用戶可匯出全部或單一網站嘅檢查記錄 CSV（UTF-8 BOM，Excel 開中文唔亂碼）同 JSON，欄位包括時間、網站名、網址、狀態、DNS IP、預期 IP、IP 對上與否、回應時間、錯誤／警告。檔案只喺用戶裝置產生，唔經伺服器。清單備份 `monitors.json` 只備份網站清單，唔包檢查記錄。

Export all or single-site check records as CSV (UTF-8 BOM for Excel) or JSON, generated on the user's device only. The `monitors.json` list backup contains the site list only, not records.
