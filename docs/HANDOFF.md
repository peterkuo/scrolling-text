# webScrollingText 接手紀錄

2026-12-18。首次發布版本 v001，分支 main。由相鄰 webapp-kit 的 tools/new.mjs 建立獨立 Git。本次需求為手機、平板使用的極簡跑馬燈，未新增跨專案偏好。共用庫未修改，docs/WEBAPP-RULES.md 保留初始化快照。

## 產品決定

- 先提供一個輸入欄及全螢幕主鍵。範例第一次取得焦點時全選。輸入時暫停，三角鍵試播，Enter 或主鍵展示，輕點或 Esc 返回。方向含向左、向右和靜止舉牌。短句預覽預設置中，長句從前緣顯示，靜止時單行縮放。
- 暫定黑底、六色、黃字 LED、75% 字級、1 倍速。可切換實心字。輸入欄上限 300 個 UTF-16 單位。字太小時改用實心字，靜止長句可能難以閱讀。彩色表情、複雜字形依裝置而異。
- 不儲存訊息或樣式，重新載入會重設。僅 webScrollingText.language 存在 localStorage。語言優先順序為網址、手動選擇、瀏覽器第一語言，無法識別用英文。
- index.html、style.css 負責畫面及安全區。app.js 管理輸入、全螢幕、常亮、語言。sign.js 用 Canvas 量字，先建點陣再依影格時間移動。原生全螢幕不可用時仍滿版顯示，工具列和鎖屏受系統限制。
- version.js 同時控制版號與 sw.js 的快取名稱。依 scope 隔離，發版後重新開啟取新版。新增網站資源時核對快取、預覽白名單與單檔打包。圖示由 tools/icons.mjs 繪製。授權和上線前查核見 [RIGHTS.md](RIGHTS.md)。

## 指令與發布

```sh
node tools/offline.mjs
node --test tools/verify.mjs
node tools/preview.mjs 43172
```

[本機預覽](http://127.0.0.1:43172/?lang=zh-TW)。同版號開發若讀到舊快取，換連接埠測試。offline.html 須與源碼一併提交，網站下載名稱為 webScrollingText.html。Ctrl+S、⌘S 與問號使用同一靜態檔。

使用者確認公開 [peterkuo/webScrollingText](https://github.com/peterkuo/webScrollingText)，Pages 來源為 main 根目錄，[正式網址](https://peterkuo.github.io/webScrollingText/)。已設定英文 About、Website、README 連結、canonical、hreflang 及 sitemap.xml 的自動入口與 18 個語系網址。GoatCounter 及 Search Console 尚未設定，未套用其他網站資料。收到「存檔並發布」才執行發布。乾淨的 main 用 node tools/publish.mjs，核對 git rev-parse HEAD、git ls-remote origin refs/heads/main、Pages 部署與線上 version.js、機身版號和離線檔。

## 驗證

- Node.js 24.20.0，8 項測試通過。包括網站地圖與語言連結、語系、快捷鍵、完整 MIT 與單檔一致、快取和圖示、預覽及靜止縮放、雙向循環。webapp-kit 的 check.mjs 已核對共用規則。
- Windows Edge 以 Playwright 暫時腳本模擬觸控與視窗，320×568、360×800、390×844、768×1024、800×1280 各含橫向，另加 1366×768。18 種語言共 198 組，未見頁面與說明水平溢出，切換語系時主鍵垂直位置不變。已修正範例裁切、橫向畫布撐高、Enter 觸發退出和長標籤換行。
- 操作驗證涵蓋輸入、清除、預覽播放及暫停、靜止、方向、色彩、LED、300 字長句、阿拉伯文、全螢幕與旋轉、Enter、Esc、輕點退出，以及停用原生全螢幕後的 3 倍像素密度模擬。已測不支援首選、手動語系、重載、直達網址與自動模式。
- Edge 實測 Ctrl+S、模擬 Meta+S 與下載入口。三份內容皆等同建置檔，未含測試訊息。單獨移至空資料夾，在全新斷網環境用 file:// 載入、切換語言、重載、播放、退出和查看授權。Service Worker 另測斷網導覽、離線新分頁與恢復連線。
- 待實測 iPhone、iPad 的 Safari、Android 手機和平板的 Chrome、主畫面安裝與離線冷啟動、瀏海及手勢區、螢幕鍵盤、常亮、背景恢復和舊快取升級。Mac 實體 ⌘S、跨平台字型與母語校對仍待驗證。
