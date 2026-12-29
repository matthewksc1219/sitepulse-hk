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
2. GitHub Actions 每 5 分鐘左右跑 `scripts/check.mjs`：Cloudflare＋Google 雙來源 DNS-over-HTTPS 查 A／AAAA／CNAME，
   再查 HTTP 狀態、跳轉、關鍵字，結果寫入 `data/status.json` 同 `data/history.json`（保留 30 日）。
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
