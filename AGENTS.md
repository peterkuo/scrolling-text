# scrolling-text 專案規則

此為獨立的 GitHub Pages Web App。先讀全域指示指定的共用庫，或相鄰的 ../webapp-kit/AGENTS.md 及其共用章節。無法存取時，讀 [完整規則快照](docs/WEBAPP-RULES.md)。本專案的具體例外優先。用繁體中文溝通。

- 先查 README.md、docs/HANDOFF.md、docs/RIGHTS.md 和 Git 工作區。保留既有修改。新偏好依共用流程維護，不在多個專案重複改寫。
- 修改後執行 `node tools/offline.mjs`、`node --test tools/verify.mjs` 及產品測試，確認離線檔與來源同步。用 `node tools/preview.mjs` 預覽。按階段本機存檔。
- 收到明確「存檔並發布」才依共用流程發布。確認該 App 的 GitHub 目的地、隱私、授權與 Pages 設定，乾淨的 main 使用 `node tools/publish.mjs`，不可跳過版本更新。另行等待 Pages 部署並核對線上版號及離線檔。

## 本專案特有需求

- 以極簡文字跑馬燈為核心，手機、平板的直橫向同等重要。保留一頁輸入、預覽、全螢幕播放和點按返回。避免新增會干擾展示的常駐圖層。
- 文字留在記憶體，僅使用者主動分享邀請或配對才傳給其他裝置。多機變更需檢查不同尺寸、時鐘、離線副本、即時連線及中斷後播放。單檔只從靜態源碼建置。新增資源需同步檢查 sw.js、tools/preview.mjs 和 tools/offline.mjs。
- 產品測試已整合至 tools/verify.mjs。更動版面或顯示邏輯時檢查 18 語系、小螢幕、平板、方向切換、長文字、靜止模式及無原生全螢幕的操作。


維護「單機播放及多機拼接」前、送驗與交付前，先讀 [知識庫第一層](docs/KNOWLEDGE.md) 的 `keep-scrolling-text` 及原決議。依 [驗收索引](tools/test-profile.json) 與前版獨立封存比對。缺件、衝突或改變真人取捨時，暫停相關自動改寫及放行，保留原始證據。 執行 `node --test tests/constitution.test.mjs`。指紋異動須核對前一份獨立封存與取代授權，不得為使測試通過而重建。
