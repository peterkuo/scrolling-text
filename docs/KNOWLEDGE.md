# scrolling-text 專案知識庫

> 最後壓縮日期：2026-12-25（R2 規範升級與四層重整）
> 本檔為 `scrolling-text` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行，不抄錄全域共通規範）。完整規則見 `../webapp-kit/docs/KNOWLEDGE.md`。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 把任何手機、平板或電腦變成零帳號、可離線、直橫向同樣好用的極簡 LED 跑馬燈與舉牌工具（並支援 2～5 台裝置實體拼接）。

### 🏛️ 不可動憲法原則
- 極簡文字跑馬燈為核心，手機與平板直橫向同等重要，維持單頁輸入、預覽、全螢幕播放與輕點返回，避免新增干擾展示的常駐圖層。
- 使用者文字與樣式僅留記憶體、不寫入 `localStorage` 或離線下載檔；僅主動使用「邀請」或「即時連線」才傳送給信任的裝置。
- 單檔 `offline.html` 僅從靜態源碼建置；新增靜態資源必須同步更新 `sw.js`、`tools/preview.mjs` 與 `tools/offline.mjs`。
- 既有儲存鍵 `webScrollingText.language` 與歷史封存前綴 `archive:webScrollingText:` 維持不遷移，避免破壞既有偏好與封存驗證。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- `2026-12-18`（需求轉述，詳見 `docs/HANDOFF.md`）：實測手機後希望全螢幕（尤其橫向）字再大一些，並有典型 LED 配色、文字閃爍與繞框跑燈。
- `2026-12-25`（協作原則轉述）：解 bug、提升穩定性與不影響使用者流程的規範補齊由 AI 以專家判斷直接修補；僅在影響使用者操作流程的取捨時才停下來討論。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

> 用白話記錄「AI 知道、但真人未必清楚」的平台限制、隱藏假設、技術取捨代價與未來可選方案。

- `2026-12-19`｜**瀏覽器與主畫面安裝版更新規則不同**｜一般分頁連網即自動抓新版，但主畫面安裝版故意鎖在 `manual` 快取，只有從「？」按「檢查更新並安裝」才更新；下載的 `offline.html` 則永不自更｜代價：同一支手機兩種入口可能暫時版本不同。
- `2026-12-20`｜**歷史封存的靜態掃描限制**｜`tools/history.mjs` 會對 `offline.html` 執行嚴格正則隔離，內嵌腳本只能直接呼叫 `localStorage.getItem/setItem/removeItem(`（連註解都不能寫裸詞 `localStorage`），且不可含 `fetch(` 或白名單外 `href`/`src`｜未來若改用 IndexedDB 須先同步改封存隔離機制。
- `2026-12-18`｜**即時拼接只走區網直連**｜`link.js` 刻意不接外部 STUN/TURN 與信令伺服器，保護隱私且可離線；但遇訪客 Wi-Fi 隔離、手機熱點或嚴格瀏覽器防火牆會配對失敗｜替代方案：改用離線「邀請」QR／連結。
- `2026-12-18`｜**全螢幕與螢幕常亮受系統限制**｜無原生 Fullscreen API 或被拒 Wake Lock 時仍以滿版顯示，但瀏覽器工具列與自動鎖屏無法強制隱藏或解除；彩色表情與字型寬高隨作業系統而異。
- `2026-12-25`｜**分享網址與統計隱私隔離**｜`#shareApp` 只分享乾淨公開網址（手動選語系才帶 `?lang=`），絕不帶入訊息內容或 `#wall=` 片段；GoatCounter 只在正式站頂層連網頁記固定路徑 `/scrolling-text/`，離線單檔與本機預覽零外部請求。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- `2026-12-18`｜單機顯示與特效｜預設黑底紅字、8 色、LED 點陣、100% 字級、1 倍速；橫向捲動放大至可用高度 94%，直向限單字寬度，靜止模式整句優先；閃爍（1.6s）與跑框（6s）預設關閉；輸入上限 300 UTF-16 單位。
- `2026-12-18`｜多機拼接架構｜捨棄外部 MQTT，採本機隨附 `qr.js` 與 `scan.js` 做離線邀請 QR／網址片段，及無中繼的 WebRTC DataChannel 即時配對；最矮裝置決定共用字高，預設 140×65 mm、間距 4 mm，可 50 ms 微調。
- `2026-12-19`｜依開啟方式隔離快取｜`browser` 與 `manual` 各自以 `scope` 隔離，整批 `cache.addAll` 原子更新，斷網不毀舊快取。
- `2026-12-21`｜路徑更名與公開清單｜由 `webScrollingText` 移至 `/scrolling-text/`（v012）並修正 `/webApps/` 連結（v013），保留原儲存鍵與封存前綴。
- `2026-12-25`｜R042 署名與清單連結（v014）｜頂列版號旁加純文字 `by TaiOne`（`#version` 僅含版號、`.release` `dir="ltr"`）；「？」底部加 18 語系 `moreApps` 外連並精準白名單。
- `2026-12-25`｜R053 分享鍵與 R034 粗體（v015）｜考量主畫面極簡與 320px 窄螢幕頂列空間，將 18 語系 `#shareApp` 置於「？」說明頁頂端（`help-top`）；`guide`/`effectsHelp`/`wallHelp` 以純 DOM `strong` 標粗動作詞。
- `2026-12-25`｜R2 規範升級、UI 打磨與 CI（v016）｜補齊 `:root` Design Tokens（`--bg`/`--surface`/`--ink`/`--muted`/`--accent`/`--line`/`--radius`/`--tap-min`）、`prefers-reduced-motion: reduce`、OG Meta（`og:type`/`title`/`description`/`url`/`image`）、全域 `error`/`unhandledrejection` 自救列 `#recovery`、`schemaVersion: 1` 安全存取包裝（相容舊字串與損毀 JSON 自動清除）、`?` 快捷鍵開說明、頂層浮動不擠動版面 1.8s Toast（`#shareStatus`/`#wallStatus`）、`#shareApp` 分享圖示與細部質感打磨（邊框微光、毛玻璃按鈕、暗底焦點環、彈窗陰影分隔線），並補上 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`。

### 踩坑與解法（防重踩）
- `2026-12-18`｜字形與按鍵交互｜已修範例裁切、橫向畫布撐高、Enter 觸發退出、長標籤換行、首次播放前關閉校準尺。
- `2026-12-19`｜舊 SW 缺 `versions.js`｜啟用與開啟時僅補回 `versions.js`，不推進已安裝版號。
- `2026-12-20`｜螢幕鍵盤遮擋與雙視窗縮小（v009／v011）｜`app.js` 依 `visualViewport` 分開處理主訊息欄捲動空間與 `#wall` 定位；v016 補上 `(field.closest('.pair') || field)` 防呆。
- `2026-12-25`｜多機配對與間距輸入｜`link.js` 重連清 `timer`、`pc.localDescription?.sdp` 防護；`panels.js` `connected()` 判空；v016 再修 `<input type="number">` 空字串／非數字時 `Number('') === 0` 會將 `#gap` 覆寫為 `0` 的隱性 Bug（改為先檢查 `raw === ''`）。
- `2026-12-25`｜CSS 變數與全域 `strong` 衝突｜(1) 原 `strong` 字級較大，需 `dialog p strong` 重設；(2) `:root` 新增 `--ink` 時會與 `#colors button` 原本用來存色票色的 `--ink` 衝到，導致色票打勾圖示隱形，v016 改名為 `--swatch` 解衝突；(3) `<dialog>` 位於 top layer，Toast 必須放進 `<dialog>` 內並採 `position: fixed` + `opacity` 切換才能浮在遮罩上方且不擠動版面（0px shift）。

## 📥 第四層：近期討論收件區（待壓縮）

（目前無；v016 R2 規範升級與四層重整已完成壓縮。）
