# scrolling-text 專案知識庫

> 最後壓縮日期：2026-12-25（初次整理）
> 本檔只記錄 `scrolling-text` 專案專屬的關鍵原則、決策與踩坑（壓縮後建議 ≤ 120 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無；R053 已依專家判斷定案置於「？」說明頁頂端，R034 重點粗體已於 v015 補齊。）

## 🏛️ 第一層：憲法原則（不可動底線）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。

- 極簡文字跑馬燈為核心，手機與平板直橫向同等重要，維持單頁輸入、預覽、全螢幕播放與輕點返回，避免新增干擾展示的常駐圖層。
- 使用者文字與樣式僅留記憶體、不寫入 `localStorage` 或離線下載檔；僅主動使用「邀請」或「即時連線」才傳送給信任的裝置。
- 單檔 `offline.html` 僅從靜態源碼建置；新增靜態資源必須同步更新 `sw.js`、`tools/preview.mjs` 與 `tools/offline.mjs`。
- 既有儲存鍵 `webScrollingText.language` 與歷史封存前綴 `archive:webScrollingText:` 維持不遷移，避免破壞既有偏好與封存驗證。

## ⭐ 第二層：核心重點與現行決策（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜單機顯示與特效｜預設黑底紅字、8 色、LED 點陣、100% 字級、1 倍速；橫向捲動以實際字形高度放大至可用高度 94%，直向限制單字寬度，靜止模式整句優先；閃爍（1.6s 週期）與跑框（6s 週期）獨立預設關閉；輸入上限 300 個 UTF-16 單位。
- `2026-12-18`｜多機拼接架構｜捨棄外部 MQTT，採本機隨附 `qr.js`（qrcode-generator）與 `scan.js`（jsQR）做離線邀請 QR／網址片段，以及同 Wi-Fi 無 STUN/TURN 的 WebRTC DataChannel 即時配對；最矮裝置決定共用字高，依實體寬度與間距（預設 140×65 mm、間距 4 mm）裁切，支援 50 ms 微調。
- `2026-12-19`｜依開啟方式更新｜一般瀏覽器分頁連網自動查版，主畫面／獨立安裝版保留 `manual` 快取僅從「？」手動更新；兩者快取以 scope 與模式隔離，下載單檔固定版本。
- `2026-12-20`｜正式站統計與歷史封存｜GoatCounter 限定 `/scrolling-text/` 正式路徑、僅送固定路徑與標題；歷史版本由 `versions.js` 按需載入，封存檔隔離 `localStorage` 並附 CSP `default-src 'none'`。
- `2026-12-21`｜路徑更名與公開清單｜由 `webScrollingText` 移至 `/scrolling-text/`（v012）並更新 `/webApps/` 連結（v013），保留 Git 歷史、舊版封存與原儲存鍵。
- `2026-12-25`｜協作自治原則｜使用者明確授權：解 bug、提升穩定性與不影響使用者流程的規範補齊由 AI 以專家判斷直接修補；僅在影響使用者操作流程的取捨時才停下來討論。
- `2026-12-25`｜R053 分享按鈕與 R034 粗體（v015）｜歸類為「純個人即時工具」，於「？」說明頂端加入 18 語系 `#shareApp`（僅分享乾淨公開網址，不帶私人文字），主畫面維持零新增按鈕；`guide`／`effectsHelp`／`wallHelp` 以純 DOM `strong` 自動標粗當地按鈕詞（無 `innerHTML`）。
- `2026-12-25`｜R042 署名與清單連結（v014 發布）｜頂列版號旁補齊不可點擊純文字 `by TaiOne`（`#version` 僅含版號，`.release` 整組 `dir="ltr"`），「？」底部加入 18 語系 `moreApps` 外連至 `https://peterkuo.github.io/webApps/`；同步於 `tools/history.mjs` 與 `tools/verify.mjs` 精準白名單該單一連結（其餘外部 `href`/`src` 仍嚴格阻擋）。

### 踩坑與解法（防重踩）
- `2026-12-18`｜字形與按鍵交互｜修正範例裁切、橫向畫布撐高、Enter 觸發退出、長標籤換行，以及首次播放前關閉校準尺的錯誤。
- `2026-12-19`｜舊 SW 缺少 `versions.js`｜啟用與開啟時補回 `versions.js` 但不推進已安裝版號，斷網維持原快取。
- `2026-12-20`｜螢幕鍵盤遮擋與雙視窗縮小（v009／v011）｜`app.js` 依 `visualViewport` 分開處理主訊息欄捲動空間與 `#wall` 對話框定位；雙視窗同步縮小時不加底部 spacer，改對焦點列做 `scrollBy` / `panel.scrollTop` 微調，保留手動捲動。
- `2026-12-25`｜多機配對與間距輸入穩定性（v015）｜`link.js` 重連前補 `clearInterval(timer)` 與 `pc.localDescription?.sdp` 防護；`panels.js` `connected()` 補 `if (!state) return;`、`#gap` 補 `Number.isFinite` 防 `NaN` 破壞 `validWall`。
- `2026-12-25`｜`style.css` 全域 `strong` 影響說明粗體｜`style.css` 原有 `strong { font-size:1.14rem; letter-spacing:-.045em }`，在說明段落引入 `<strong>` 須以 `dialog p strong { font-size:inherit; letter-spacing:normal; font-weight:650 }` 隔離。

## 📥 第三層：近期討論收件區（待壓縮）

（目前無；v014 規範檢查與 R042 修補已完成收尾壓縮。）
