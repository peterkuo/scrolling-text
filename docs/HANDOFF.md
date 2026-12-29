# scrolling-text 接手紀錄

## v020 · 單機播放及多機拼接（定案追溯）

只補定案依據與驗收索引，未變更產品。見 [知識庫第一層](KNOWLEDGE.md) 的 `keep-scrolling-text` 與 [驗收範圍](../tools/test-profile.json)。相關修改先對照原例、邊界和恢復步驟。裝置能力另驗，索引不代表實機通過。


## v020 · 讓拼接入口可辨識（批次 #590）

- 使用者已確認實作、Git 和 GH。基準 v019（771129f）。頂列雙螢幕圖示與「拼接」文字在手機也可見，視窗標題為「多機拼接」。問號的「分享這個應用程式」維持乾淨連結。18 語系同步，設定格式、播放、色圈與觸控區未變動。
- [驗收範圍](../tools/test-profile.json)涵蓋輸入、全螢幕及拼接。26 項單元檢查、共用嚴格 lint 和 8 項 smoke 通過。Edge 12 個視窗尺寸 × 18 語系檢查頂列、標題和說明，另測兩種連結、QR 解碼、跨頁載入與斷網單檔。實機相機、跨機並排及系統分享面板仍待驗。
- 由共用發布入口沿用 v020 並封存 v019，公開目錄走投遞佇列。以 Pages 實際部署與目錄登記為準。

## v019 · 極簡網址＋QR 分享與全螢幕對齊浮動列（2026-12-27）

- **前版基準**：`v018`。
- **架構大瘦身**：依使用者拍板，整套移除舊版多機拼接（`wall.js`、`panels.js`、`link.js`、`scan.js`／`jsQR`、WebRTC 互掃、相機權限與 mm 校準尺），`offline.html` 體積大幅縮減過半，第三方僅保留輕量 `qr.js`（`qrcode-generator` MIT）。
- **網址片段 `#s=` ＋ QR 分享彈窗（`share.js`）**：
  - 頂列「分享」鈕開啟 `#shareDialog`，直接顯示這則跑馬燈的 QR 碼（編入文字、顏色、字級、速度、方向、LED、閃爍、跑燈於 `#s=` 片段，不經伺服器）＋「複製連結」／系統分享鈕。
  - 開啟帶 `#s=` 網址自動帶入全部設定並自網址列清除片段。
- **邊緣滑入、純字高跑速與全螢幕對齊浮動列（`sign.js`、`app.js`、`style.css`）**：
  - 全螢幕捲動模式改從螢幕邊緣滑入（`wrapReady` 防首圈殘影），速度純跟字高連動（`font × 1.45 × speed`），不同大小手機調到相同視覺字高即自然同速。
  - 全螢幕輕點畫面喚出底部半透明浮動列（`⏮` 重頭、`⏪` 後退、`⏯` 暫停、`⏩` 快進、`⇄` 換方向、`A−`/`A+` 即時字級微調、`✕` 退出；3.5 秒無操作自動隱藏、暫停時常駐、長按連滑、鍵盤支援 `Esc`/`Space`/`←`/`→`/`R`/`+`/`-`），平時零干擾且杜絕手滑誤退。
- **規範與質感收斂**：`#language` 收進「？」頂端（手機 `<header>` 降至 `54px ≤ 56px`）、補上 `pagehide`＋`visibilitychange` 雙事件釋放 Wake Lock（`R194`）、18 語系同步更新。
- **品質驗收**：
  - `node --test tools/verify.mjs` **25/25 通過**、`stability-lint.mjs --strict` **0 error / 0 warning**、`stability-smoke.mjs` **8/8 gates 通過**。
  - 獨立唯讀「評審團 2.1」實看 4 張桌機／手機截圖評分 **95 / 100（零 P0、零 P1，R105/R110/R099/R053 全綠）**，並已順手修畢 3 項 P2 微調（靜止模式隱藏 `#stageDir`、`#preview` SVG `viewBox`、全螢幕鍵盤 `Space` 不搶 `#stageBar` 焦點鈕）。

## v018 · Wave 3 `R114` 儲存鍵遷移（2026-12-27）

- **前版基準**：`v017`（`0b781d2`）。
- **本版內容**：`app.js` 與 `tools/verify.mjs` 由舊 `webScrollingText.language` 遷至 `scrolling-text.language`（保留資料夾／Repo／Pages 網址不搬站）；`tools/history.mjs` 未來封存下載檔名與前綴改為 `scrolling-text-vXXX.html` 與 `archive:scrolling-text:<ver>:`（既有 `history/*.html` 唯讀不動，`tools/history.test.mjs` 相容舊／新前綴）；`version.js` 升為 `v018` 並重建 `offline.html`。

## v017 · 依 REVIEW.md 完成 Top 3 與關鍵 Bug 修繕

- **預覽所見即所得（不斷播、保留捲動進度）**：
  - `app.js`：`running` 預設改為 `!prefers-reduced-motion`（開啟即自動流動預覽）；`message.oninput` 與 `panels.js` `field.oninput` 不再強制設 `running = false`；輕點 `#screen` 畫布亦可直接切換暫停／播放。
  - `sign.js`：`render(options)` 新增 `preserve` 模式，在編輯文字、換色、調整字級、切換 LED／閃爍／跑燈與視窗微調（`ResizeObserver`）時保留 `elapsed` 與捲動 `offset` 進度不跳回起點；手機直向預覽改以比例預留底部空間並減少垂直偏移，提升可視字高與置中感。
- **全螢幕防誤觸退出機制 ＋ 手機色票 44px 熱區**：
  - `app.js` / `panels.js` / `style.css`：單機全螢幕 `#exit` 與多機全螢幕 `#projectionExit` 共用 `createExitGuard`——輕點第一次僅喚出底部半透明確認膠囊（`exitConfirm`，2.5 秒後自動淡出不留常駐圖層），2.5 秒內再點一次才退出；鍵盤 `Esc` 與原生退出維持立即返回。
  - `style.css`：手機直向（`< 660px`）將 `.palette` 改為縱向排列並解除 `#colors` 71% 寬度限制，使 8 顆色票撐滿整列達 ≥ 44px 觸控寬度；同步微調 `#board` 高度計算確保首屏 `#show` 主鍵完整可見。
- **重整 `#wall` 多機角色分流與失敗引導**：
  - `index.html` / `style.css`：將客端入口 `#join`（「加入別人的螢幕」`joinWall`）自 `#wallText` 同列拆出置於頂部獨立列，與下方房主設定區以細線區隔。
  - `panels.js` / `locales.js`：WebRTC 即時配對失敗或逾時改顯示 18 語系 `liveFailed`，明確引導改用上方的「邀請」QR 碼；補齊全部 18 語系 `exitConfirm`、`liveFailed`、`joinWall`。
- **建置與驗證**：
  - 版號更新為 `v017`（`version.js`），執行 `node tools/offline.mjs` 重建 `offline.html`。
  - `node --test tools/verify.mjs` **26/26 通過**；`stability-lint.mjs scrolling-text` **0 error(s)**；`stability-smoke.mjs scrolling-text` **5/5 gates 通過**。

## v016 · R2 規範升級、UI 打磨、CI 與穩健性修補

- **四層知識庫**：將 `docs/KNOWLEDGE.md` 升級為最新四層黃金結構（願景／憲法／真人原話 → 給人看的技術真相 → 核心決策與踩坑 → 近期收件區），保留全部既有憲法與決策並壓縮至約 60 行。
- **防禦性前端與穩健性**：
  - `app.js`：`readSavedLanguage()` / `writeSavedLanguage()` 以 `try/catch` 安全包裝 `localStorage`（維持 `webScrollingText.language` 鍵名，寫入 `{ schemaVersion: 1, lang }`，向後相容舊純字串，遇損毀 JSON 安全清除降級，且符合 `tools/history.mjs` 封存正則隔離）。
  - 新增全域 `error`（忽略 `ResizeObserver loop`）與 `unhandledrejection` 逃生出口 `#recovery`（低調提示＋「重設設定／重新載入／關閉」，支援 18 語系 `errorHint`/`errorReset`/`errorReload`）。
  - 維持 Zero CDN Drift（`offline.html` 僅保留精準白名單 `#moreApps` 連結，零外部執行期依賴）。
- **系列一致性與 UI 專業打磨**：
  - `style.css`：補齊共用 Design Tokens（`--bg`/`--surface`/`--ink`/`--muted`/`--accent`/`--accent-hover`/`--accent-ink`/`--line`/`--radius`/`--tap-min`）、`@media (prefers-reduced-motion: reduce)`、深底焦點環（`#board`/`#projection` 用 `--accent`）、細緻質感（`#board` 內光影、`.effects`/`#preview` 毛玻璃、`.field`/`#show` 微立體與按壓回饋、滑桿圓點 hover/active 光暈、彈窗邊框陰影與頂列分隔線）；將色票局部變數 `--ink` 改名 `--swatch` 以免與全域 `--ink` 衝突。
  - `index.html`：補齊 Open Graph（`og:type`/`og:title`/`og:description`/`og:url`/`og:image`）；`#shareApp` 維持置於「？」頂端（`help-top`，守住主頁極簡與窄螢幕頂列空間）並加入內嵌分享圖示。
  - **微互動契約**：`#shareStatus` 與新增 `#wallStatus` 改為 top-layer 浮動 `.toast`（0px 版面位移、1.8 秒自動淡出），`#copy` 按鈕 1.8 秒後自動恢復文字；新增全域 `?` 快捷鍵開說明（輸入欄／播放／彈窗中不搶鍵），搭配既有 `Esc` 與 `Ctrl/⌘+S`。
- **抓出並修復的 Bug**：
  - `panels.js` `#gap`：`<input type="number">` 輸入非數字或清空時瀏覽器回傳 `''`，原 `Number('') === 0` 會誤把間距重設為 `0`；改為先檢查 `raw === ''` 才保留原值。
  - `app.js` `fitPanel()`：`field.closest('.pair')` 補 `|| field` 防空參考；色票 `--ink` 改 `--swatch` 防止打勾圖示與點色同色不可見。
- **CI 與封存**：
  - 封存 `v015`（`20eebd67d0260ded11da8470b2f3fbf862e66b48`）至 `history/v015.html` 與 `history/index.json`，並以 `node tools/offline.mjs` 重建 `v016` 離線單檔。
  - `tools/preview.mjs` 匯出 `isAllowedPreviewFile` 並保留直接執行相容性；新增 `tools/smoke.mjs` 與 `.github/workflows/verify.yml`（含靜態驗證、無頭瀏覽器桌機／手機煙霧測試與部署後 Pages 檢查）。
- **本機驗證**：`node --test tools/verify.mjs` **26/26 通過**；所有 `.js` 與 `tools/preview.mjs`/`tools/smoke.mjs` `node --check` 通過；無頭 Edge（CDP，暫存腳本已刪）通過 `desktop-1280x800`、`mobile-390x844`、`narrow-320x568`、`land-844x390`、`rtl-ar-390x844` 及 `file://` `offline.html`（0 `console.error`/`pageerror`/失敗請求、0 溢位、Toast 0px 位移與 1.8s 淡出、版本歷史含 `v015`、損毀 JSON 自動復原、`#recovery` 觸發與關閉、`Ctrl+S`/`?`/`Esc`）。
- **待測項目**：iPhone／iPad Safari、Android Chrome 實機檢視 `v016` 質感與 `#recovery`/`.toast`、主畫面手動更新與離線冷啟動、跨裝置 Wi-Fi WebRTC 配對與接縫、GitHub Actions 首次執行結果與 18 語系 `error*` 母語校對。

## v015 · R053 說明頂端分享鍵、R034 重點粗體與多機穩定性修補

- **R053 分享按鈕**：歸類為「純個人即時工具」，將通用分享按鈕（`#shareApp`，最小高 `44px`，18 語系）置於「？」說明頁頂端顯眼處，守住主畫面極簡；僅分享公開網址（含手動選取語系參數，不帶訊息與片段），優先 `navigator.share`、備援剪貼簿複製並顯示 `#shareStatus`，離線單檔同可用。
- **R034 重點粗體**：以純 DOM `strong`（零 `innerHTML`）自動加粗 18 語系 `guide`、`effectsHelp`、`wallHelp` 的關鍵動作詞，保留原段落與字級。
- **穩定性修補**：
  - `link.js`：客端 `ch.onopen` 重設前先 `clearInterval(timer)` 防止重連時 ping 計時器洩漏；ICE 蒐集改用 `pc.localDescription?.sdp?.includes(...)` 防中途斷線拋錯。
  - `panels.js`：`connected()` 開頭加 `if (!state) return;` 防未初始化存取；`#gap` 改用 `Number.isFinite` 防非法輸入將 `state.gap` 寫成 `NaN`。
- **本機驗證**：`node tools/offline.mjs` 重建離線檔，`node --test tools/verify.mjs` **25/25 通過**（含 18 語系 R053 鍵與 R034 粗體關鍵詞覆蓋檢查）；無頭 Edge（CDP，暫存腳本已刪）確認 0 筆 `console.error`/`pageerror`/失敗請求，`#shareApp` 複製純淨網址、`guide`/`effectsHelp`/`wallHelp` 粗體字級正常、`#gap` 防呆與 `1280x800`/`390x844`/`file://` `offline.html` 均無水平溢位。
- **待測項目**：iPhone／iPad Safari、Android Chrome 實機檢視 R042 署名、`#shareApp` 分享與 `#moreApps` 另開分頁、主畫面手動更新與離線冷啟動、跨裝置 Wi-Fi WebRTC 配對與接縫、18 語系文案母語校對。

## v014 · R042 署名與清單連結、知識庫建檔

- **R042 署名與清單連結**：頂列版號旁補齊不可點擊、可選取的純文字 `by TaiOne`（`#version` 維持僅含 `v014`，`.release` 整組 `dir="ltr"`，字色 `#626056` / `#716f65` 皆達對比 AA ≥ 4.5:1 且單行不擠動操作區）；「？」說明底部新增 18 語系 `moreApps` 原生連結指向 `https://peterkuo.github.io/webApps/`（`target="_blank"`、`rel="noopener noreferrer"`、最小高 `44px`，附另開分頁 `aria-label`），`offline.html` 同步保留。
- **離線與封存白名單**：`tools/history.mjs` 與 `tools/verify.mjs` 精準白名單單一 `#moreApps` 連結（非全域替換），其餘外部 `href`/`src` 仍嚴格阻擋。
- **知識庫**：依範本補建 `docs/KNOWLEDGE.md`，保留本專案憲法原則、關鍵決策與踩坑紀錄；`docs/HANDOFF.md` 補記 `v013` 與 `v014`。
- **本機驗證**：`node --test tools/verify.mjs` 25/25 通過；靜態檢查 14 個 `.js` 語法、79 個 DOM `id` 無重複、`sw.js` 49 項資源均在 `preview.mjs` 放行清單且無根路徑寫死。無頭 Edge（CDP）驗證 0 筆 `console.error`/`pageerror`/失敗請求，走完輸入、LED／閃爍／跑燈／靜止／右捲／預覽／全螢幕 Esc 返回／清除／拼接開關／說明與歷史版本展開、語系 `zh-TW` `localStorage` 重整還原，以及 `file://` 開啟 `offline.html`；`1280x800`、`390x844`（含 18 語系與 `ar` RTL）、`320x568`、`844x390` 均無水平溢位，`.release` 單行不重疊，`#show` 可見。
- **已知限制與下一步**：
  - 待討論：**R053 分享按鈕歸類**（建議歸類「純個人即時工具」，將通用分享鍵置於「？」頂端以守住主頁極簡）、**R034 說明局部粗體**。
  - 實機待測：iPhone／iPad Safari、Android Chrome 實機檢視 R042 署名與 `#moreApps` 另開分頁、主畫面手動更新與離線冷啟動、跨裝置 Wi-Fi WebRTC 配對與接縫、Mac 實體 ⌘S、18 語系 `moreApps` 母語校對。

## v013 · 公開清單連結

- 修正 README 與站內公開清單連結至現有 `/webApps/` 路徑，並封存 `v012`。

## v011 發布 · R016（批次 #234）

- 修正鍵盤令整個視窗一起縮小時，焦點欄位留在畫面外的問題。只在焦點或可視尺寸變更時調整，保留手動捲動及鍵盤覆蓋時原有的空間處理。主畫面訊息欄與多機設定對話框分開處理。另驗文字、裝置間距、長文字、靜止與無原生全螢幕時的展示和退出。保留目前桌面預覽區高度。
- 25 項測試通過。Edge 在本機、模擬安裝模式及單檔驗證縮窗、旋轉尺寸、可視區縮小與復原。18 語系 × 390×400、844×200 在 900 ms 內欄位完整可見。首次重排 130 ms 時偶有尚未就位。
- 批次 #241 依使用者確認，沿用上述預覽版號提交、封存上一版並發布到 GitHub Pages。手機與平板實機待驗。

## v010 更新說明（R030）

- 「？」把更新與下載說明各自放在對應操作旁。另存目前版本不會更新主畫面版。區網 HTTP 無 Service Worker 時不顯示手動更新指示。保留既有更新機制，依本輪授權提交及發布，手機實測待確認。

## v009 螢幕鍵盤修正

- 主訊息欄在鍵盤開啟時補足捲動空間。多螢幕視窗依可視高度和位移調整，鍵盤開啟時標題一起捲動。焦點處理涵蓋動態新增的尺寸欄。
- webapp-kit 已新增螢幕鍵盤遮擋與捲動驗收。以 origin/main 的下一版預覽，重建 offline.html，`node --test tools/verify.mjs` 通過 24 項。本機及正式版共用 v009。
- Windows Edge 模擬鍵盤可見範圍、直橫向、部分安全區及頂端位移，手機直橫向比對 18 語系，另測平板尺寸。區網及離線單檔已檢查主訊息、多螢幕文字、螢幕尺寸、間距、配對碼欄及手勢捲動。配對碼僅測輸入，未使用相機或連線配對。
- 待實機確認 iPhone Safari 和主畫面開啟時的鍵盤動畫、欄位切換、旋轉、捲動與收起復原，再依序測 iPad、Android 手機和平板。

## v006 正式站瀏覽統計

- 使用 taione 的 GoatCounter，限定正式站 /webScrollingText/ 及其 index.html。線上頂層頁面可見時只計一次，僅傳固定路徑、固定標題及隨機防快取值。不載入第三方統計腳本。此設定取代先前統計相關紀錄，搜尋驗證維持原狀。
- 執行 node --test tools/verify.mjs 檢查私人參數隔離及離線、預覽、其他路徑不計數。發布時另核對正式請求，後台收件須獨立確認。

## v005 依開啟方式更新

- 一般分頁在開啟或重載時自動查版，主畫面與獨立安裝版保留舊有 manual 快取，只有從說明按「檢查更新並安裝」才更新。browser 快取獨立，整批取得成功才換版。離線沿用可用快取，下載的 HTML 維持原版。此規則取代下方舊版兩種方式都手動更新的紀錄。
- 保留 version.js 與原專案的操作保護。舊版 Service Worker 尚未交接時，可能需要再開啟一次。實機待測 iPhone、iPad、Android 手機與平板，特別是主畫面與瀏覽器交替開啟。
- 本機驗證通過 Node 測試 19 項。Edge 手機尺寸模擬以先前 Git 版建立快取，再切換新版，確認一般分頁自動升級、模擬主畫面保留原版、手動更新後兩種模式均可離線重開。

### 先前紀錄

- 本次發布目標 v004，分支 main。已驗證 18 份安裝檔及 Edge 本機繁中預填「跑馬燈」。Node 測試 18 項通過。 上線後核對公開目錄、正式快取與本機清單。

## 主畫面預設名稱

- 安裝名稱跟隨當前介面，包含網址指定、手動選擇與切回自動。 名稱沿用公開目錄，啟動位置不隨語言改變。
- 修改 tools/directory-names.json 或圖示後執行 node tools/offline.mjs，同步更新 home-names.js、18 份安裝檔與單檔離線版。 sw.js 快取各語系安裝檔。
- 本機共用清單已刷新。Edge 手機尺寸模擬驗證 Apple 名稱、瀏覽器解析的安裝檔、語言切換和斷網重開。另測 file:// 離線開啟。 iPhone、iPad 及 Android 的實機新增、圖示文字與啟動仍待驗證。既有圖示不保證自動改名。本次主畫面名稱更新列入 v004，沿用 https://peterkuo.github.io/webScrollingText/ 的 main 根目錄部署。

## 舊版手動更新與頂端檢查（歷史紀錄）

本次列入 [webApps](https://peterkuo.github.io/webApps/) 公開目錄，README 加入回程連結。當時首次成功快取後，僅在問號內按「檢查更新並安裝」才查版。新版下次啟動生效。

Edge 模擬手機、平板直橫向與安全區，測過重開、復線不換版、更新失敗保留原版，以及安裝後斷網重開。仍需在 iPhone、iPad 的 Safari 和主畫面實測頂端清晰度及工具列伸縮，Android 手機和平板 Chrome 亦待實機確認。

2026-12-18。v001（b6e900b）後的 v002 發布內容包含單機顯示改版與多機拼接。發布版號以 version.js 為準，請用 GitHub Pages 部署紀錄和線上檔案核對。由相鄰 webapp-kit 的 tools/new.mjs 建立獨立 Git。本次需求為手機、平板使用的極簡跑馬燈，未新增跨專案偏好。共用庫未修改，docs/WEBAPP-RULES.md 保留初始化快照。

## 產品決定

- 先提供一個輸入欄及全螢幕主鍵。範例第一次取得焦點時全選。輸入時暫停，三角鍵試播，Enter 或主鍵展示，輕點或 Esc 返回。方向含向左、向右和靜止舉牌。短句預覽預設置中，長句從前緣顯示，靜止時單行縮放。
- 使用者實測手機後希望全螢幕尤其橫向時字再大一些，並希望有更典型的 LED 配色、文字閃爍和繞框跑燈。現預設黑底紅字、八色、LED、100% 字級、1 倍速。以實際字形高度及點陣發光列量測，橫向捲動目標為可用高度 94%，直向限制單字寬度。靜止時整句優先。兩個效果獨立、預設關閉，文字每 1.6 秒明暗循環一次，邊燈三組光尾順時針每 6 秒一圈。可切換實心字。輸入欄上限 300 個 UTF-16 單位。字太小時改用實心字，靜止長句可能難以閱讀。彩色表情、複雜字形依裝置而異。
- 不儲存訊息或樣式，重新載入會重設。僅 webScrollingText.language 存在 localStorage。語言優先順序為網址、手動選擇、瀏覽器第一語言，無法識別用英文。
- index.html、style.css 負責畫面及安全區。app.js 管理輸入、全螢幕、常亮、語言。sign.js 用 Canvas 量字，先建點陣再依影格時間移動。原生全螢幕不可用時仍滿版顯示，工具列和鎖屏受系統限制。
- 快取依 scope 隔離，一般分頁開啟或重載時自動查版，安裝版由問號手動更新。新增網站資源時核對快取、預覽白名單與單檔打包。圖示由 tools/icons.mjs 繪製。授權和上線前查核見 [RIGHTS.md](RIGHTS.md)。

## 多機拼接

- 雙螢幕圖示進入 2 至 5 台拼接。橫放、垂直中心對齊，位置由左至右。預設每台 140 × 65 mm，統一間距 4 mm。可直接填可見寬高或用 5 公分校準線。最矮裝置決定共用字高，依前面各台的實體寬度與接縫計算裁切位置。sign.js 共用單機渲染，透過房主量測的字串寬高和絕對時間軸對齊字體比例、方向、閃爍及整圈邊燈。各機可獨立微調 50 ms。
- 邀請模式把文字、外觀、尺寸和起算時間放在網址片段，其他裝置掃碼或貼上，靠本機時鐘續播。離線時需事先開好程式並用內建掃描。每台自行選位置，修改後重發。不要把含私人文字的邀請放進文件。wall.js 驗證格式與尺寸，panels.js 管理介面、相機、校準及播放。
- 即時模式在同一 Wi-Fi 透過 link.js 建立 WebRTC DataChannel，一台一台互掃或貼上配對資訊，無公開訊息服務。新裝置優先選空位。房主在拼接視窗編輯，其他裝置回傳校準尺寸，取較短往返時間估算時差。關閉視窗保留連線，選離開才斷開。斷線後保留最後設定，重新配對需手動。部分 Wi-Fi、熱點或瀏覽器會阻擋連線，此時可改用邀請。跨平台系統字型、時鐘與瀏覽器工具列可影響實際接縫。
- qr.js、scan.js 為本機隨附相依，授權見 THIRD_PARTY.txt 及離線檔。兩個模式都只和信任的人分享。未採用原先討論的外部 MQTT。開發用 .qa.local 不提交。

## 指令與發布

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 43183
```

[本機預覽](http://127.0.0.1:43183/?lang=zh-TW)。同版號開發若讀到舊快取，換連接埠測試。offline.html 須與源碼一併提交，網站下載名稱為 webScrollingText.html。Ctrl+S、⌘S 與問號使用同一靜態檔。

使用者確認公開 [peterkuo/webScrollingText](https://github.com/peterkuo/webScrollingText)，Pages 來源為 main 根目錄，[正式網址](https://peterkuo.github.io/webScrollingText/)。已設定英文 About、Website、README 連結、canonical、hreflang 及 sitemap.xml 的自動入口與 18 個語系網址。GoatCounter 及 Search Console 尚未設定，未套用其他網站資料。收到「存檔並發布」才執行發布。乾淨的 main 用 node tools/publish.mjs，核對 git rev-parse HEAD、git ls-remote origin refs/heads/main、Pages 部署與線上 version.js、機身版號和離線檔。

## 驗證

- Node.js 24.20.0，15 項測試通過，涵蓋邀請驗證、尺寸與接縫、第三方授權與離線掃碼程式、橫向字高、閃爍曲線、跑燈邊界。包括網站地圖與語言連結、語系、快捷鍵、完整 MIT 與單檔一致、快取和圖示、預覽及靜止縮放、雙向循環。webapp-kit 的 check.mjs 已核對共用規則。
- Windows Edge 以 Playwright 暫時腳本模擬觸控與視窗，320×568、360×800、390×844、768×1024、800×1280 各含橫向，另加 1366×768。18 種語言共 198 組，未見頁面與說明水平溢出，切換語系時主鍵垂直位置不變。已修正範例裁切、橫向畫布撐高、Enter 觸發退出和長標籤換行。
- 操作驗證涵蓋輸入、清除、預覽播放及暫停、靜止、方向、色彩、LED、300 字長句、阿拉伯文、全螢幕與旋轉、Enter、Esc、輕點退出，以及停用原生全螢幕後的 3 倍像素密度模擬。已測不支援首選、手動語系、重載、直達網址與自動模式。
- Edge 實測 Ctrl+S、模擬 Meta+S 與下載入口。三份內容皆等同建置檔，未含測試訊息。單獨移至空資料夾，在全新斷網環境用 file:// 載入、切換語言、重載、播放、退出和查看授權。Service Worker 另測斷網導覽、離線新分頁與恢復連線。
- Edge 844×390 模擬，以畫布非透明像素量測，預設捲動「臺灣加油！」由 53% 增至 94%，HELLO 由 44% 增至 93%。另測實心字、旋轉、兩效果單獨與併用、靜止時暫停、18 語系控制列、單檔斷網開啟雙效果。
- Edge 五個獨立瀏覽器環境以模擬相機掃碼，逐一配對、自動選空位、播放中改字成功，掃完串流停止。另以兩環境讀取 QR 內容後貼碼配對、校準回傳、斷線續播。單檔斷網後可產生邀請及貼碼加入。已修復首次播放前關閉校準尺的錯誤。18 語系 198 組版面含拼接視窗無水平溢出。
- 135×63、160×75、145×69 mm，間距 6 mm 的三個模擬畫面，兩個時間點比對與總畫面的像素透明度。向左 LED、向右實心字與邊燈、靜止 LED 與邊燈共六組，各組逾十萬個亮像素中最多九點差值超過 10/255。
- 待實測跨裝置 Wi-Fi、相機對焦、系統時鐘差異、實際接縫。另待實測 iPhone、iPad 的 Safari、Android 手機和平板的 Chrome、主畫面安裝與離線冷啟動、瀏海及手勢區、螢幕鍵盤、常亮、背景恢復和舊快取升級。Mac 實體 ⌘S、跨平台字型與母語校對仍待驗證。

## v012 · 直接更名

- webScrollingText 移至 [scrolling-text](https://peterkuo.github.io/scrolling-text/)，保留 Git 歷史、舊版封存與原有偏好儲存鍵。舊圖示可能需要從新網址重新加入主畫面。後續使用新專案名稱，較早的紀錄沿用當時路徑。
