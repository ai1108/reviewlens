# V1.4 測試報告
- PASS：100 份本機 HTTP 資源逐位元核對
- PASS：20 店研究 JSON、品牌與地圖、入口檔逐位元不變；manifest 僅更新版本
- PASS：20 店共 120 項原有摘要逐項確認，分組顯示無漏項；20 店檢索範例顯示、三種分析頁籤留白、住宿統計卡置中 CSS 檢查
- PASS：JavaScript 語法、20店查詢、資料隔離、證據索引、比較比例及既有導覽模擬測試
- 私人版 test_logic、test_map、test_tour、test_v12、test_lookup、test_v13、test_v14 通過；公開版查詢及 V1.4 呈現測試通過
- 未完成實際瀏覽器視覺驗收：目前缺可用 Chromium 執行檔；未部署
- 評論智慧查詢搜尋既有評論分析，不提供即時生成式 RAG；相關評論搜尋範例為既有 Top-5 檢索結果

## 公開發布準備追加驗證（2026-12-28）
- PASS：主站及地圖 JavaScript 語法檢查；20 店、120 原摘要分組及相關搜尋範例；20 店主題查詢、證據 ID、跨飯店隔離及比較比例程式測試
- PASS：讀取現有字型 cmap，網站與資料中 999 個漢字原缺 73 個；已補齊正常／粗體兩種字重，靜態字形覆蓋均 999/999。未證明瀏覽器實際字型渲染
- BLOCKED：工作環境的 Chromium 執行檔缺失；獨立瀏覽器嘗試本機預覽遭連線拒絕。桌面、手機瀏覽器實際截圖、版面溢出、字型渲染與觸控操作尚未驗收
- BLOCKED：GitHub CLI 未登入；未建立 repository、未推送、未部署。必須先完成實際視覺驗收
- PASS：追加發布包全部 109 個 HTTP 資源逐位元比對；原始網站 JS、HTML、主樣式、研究資料及圖像未變更；新增字型 CSS 規則與說明文件。

## 正式上線後追加驗收（2026-12-28）
- PASS：GitHub Pages 部署及 HTTPS，正式 URL 可開啟，部署紀錄：https://github.com/ai1108/reviewlens/actions/runs/52309802791
- PASS：正式站桌面 Chromium 實際畫面及導覽、搜尋、總覽、優缺點、爭議、評論智慧查詢、收藏、住宿比較與研究頁操作。
- PASS：GitHub Actions Playwright Chromium 測試，1440×900、768×1024、390×844、320×700，字型正常／粗體載入、版面寬度、核心功能檢查均通過；45 份截圖與結果檔案已保存於工作流程 artifact。https://github.com/ai1108/reviewlens/actions/runs/52310679877
- 限制：手機驗收是 Chromium 模擬尺寸，非實體 iPhone 或 Android；截圖 artifact 已產出，但本次未能下載檢視手機截圖。
- 上方 BLOCKED 記錄為部署前歷史狀態，正式上線後已有上述進展。
