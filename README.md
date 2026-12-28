# ReviewLens｜多評論觀點整理與爭議分析系統

**東吳大學｜人工智慧概論｜B08 組期末專題 · V1.4**

**正式網站：[ai1108.github.io/reviewlens/](https://ai1108.github.io/reviewlens/)** · [部署紀錄](https://github.com/ai1108/reviewlens/actions/runs/52309802791) · [多裝置驗收](https://github.com/ai1108/reviewlens/actions/runs/52310679877)

ReviewLens 是一個以旅客歷史住宿評論為基礎的互動式研究成果平台。我們結合自然語言處理、文字向量化、階層式分群、面向情緒分析、生成式摘要及檢索增強生成（RAG）實驗，將分散的大量評論整理為可比較的住宿面向、正反觀點及可追溯的證據索引，協助旅客依自身需求理解住宿特色與可能的取捨。

本平台不是訂房平台、住宿品質排行榜或即時 AI 聊天機器人。

## 網站功能

- **住宿探索**：依行政區、住宿類型及名稱查找住宿，透過地圖或住宿列表進入分析
- **旅客評論分析**：評論總覽、面向情緒分布、正負觀點摘要及爭議候選
- **評論智慧查詢**：搜尋已完成的面向摘要及證據索引，並查看預先執行的語意檢索及 RAG 研究案例；不即時生成答案，也不假稱執行即時向量檢索
- **我的收藏與住宿比較**：不需登入，可收藏住宿並比較最多四間；收藏、搜尋／查詢紀錄由瀏覽器本機保存，不跨裝置同步
- **關於研究**：資料來源、分析方法、實驗結果與限制

## 研究範圍與資料規模

原設計以臺北市與新北市為研究區域；V1.4 實際納入的資料皆位於臺北市，每間至少有 300 則經清理、去重後的有效評論。

| 研究項目 | 數量 |
| --- | ---: |
| 住宿業者 | 20 |
| 有效評論 | 16,526 |
| 評論片段 | 58,398 |
| 已辨識面向的片段 | 37,920 |
| 階層式分群 | 14,169 |
| 主要面向／子面向 | 8／15 |
| 方向摘要（含 1 筆備援摘要） | 564 |
| 爭議候選（300 組飯店 × 子面向） | 265 |
| 預先執行的 RAG 評估案例 | 12 |

上述各數量的分析單位不同，不應將評論片段、面向標註數及獨立評論數混為一談。

## 研究方法

1. 資料清理、去重、語言辨識、評論切分與穩定 ID 建立
2. 使用多語言 Sentence Transformers（paraphrase-multilingual-MiniLM-L12-v2）建立 384 維向量
3. 各飯店獨立執行階層式分群（average linkage、cosine distance，切割門檻 0.45）
4. 規則式面向情緒標註，保留正向、負向、中立、混合及未判定；以抽樣評估而非宣稱全量標註正確
5. 產生正負向摘要並保留證據索引；同一飯店及子面向存在不同評論的相反觀點時列為爭議候選
6. 比較檢索方式、執行 Top-5 語意檢索及離線 RAG 問答實驗
7. 結合人工抽查、實驗評估與跨飯店檢查，將研究結果轉為靜態網站資料

## 實驗與閱讀限制

深入評估使用三間代表住宿、45 則抽樣評論、105 個片段，其中 15 則評論為固定人工抽查樣本。12 題預先執行的 RAG 回答皆經人工評分，合計 45／54（83.33%）；這不是全站準確率，亦非獨立盲標結果。

- 265 組為依研究定義辨識的爭議**候選**，不等於全部經人工語意驗證；未判定情緒不能視為中立
- 公開版提供衍生摘要、統計與證據 ID，不直接重發原始評論全文；預先執行的問答案例為公開改寫，保留原案例的已知錯誤與限制
- 住宿評論具時間、來源、旅客樣本與語言分布差異；不可將情緒比例直接解讀為客觀住宿品質排名
- 住宿地址、座標與外部連結仍有人工複核限制；地圖僅供探索參考
- 完整實驗口徑與限制另見網站「關於研究」與 `data/manifest.json`

## 本機使用

下載或解壓專案後，於含有 `index.html` 的根目錄開啟終端機：

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

瀏覽器開啟 http://127.0.0.1:8000/ 。請透過 HTTP 預覽，而不是直接以 file:// 開啟 HTML，確保 JSON 資料可載入。按 Ctrl+C 可停止伺服器。

## 技術與檔案結構

HTML5、CSS3、JavaScript、JSON，無需會員、後端服務或金鑰即可使用公開網頁。使用相對路徑與本機字型資源，適用 GitHub Project Pages。

```text
.
├── index.html          網站入口
├── app.js              前端互動、資料讀取及圖表
├── style.css           響應式介面
├── data/               公開衍生資料、研究摘要及飯店 JSON
├── assets/             品牌、插畫、授權照片及字型
├── map/                手繪地圖介面
├── .nojekyll           靜態發布設定
├── VERSION.json
├── CHANGELOG.md
├── STATUS.md
└── TEST_REPORT.md
```

## 資料來源、授權與素材

- **評論資料**：Mendeley Data，*Online Review Dataset from Agoda and Trip.com for Tourist Hotels in Taipei*，[資料集 DOI：10.17632/z47pkh4x95.1](https://doi.org/10.17632/z47pkh4x95.1)。資料集標示 CC BY 4.0，但個別第三方評論再散布權未確認，因此公開版不收錄原始評論全文
- **照片**：7 間住宿採用來源與授權已記錄的 Wikimedia Commons 圖片，其餘 13 間使用插畫替代。各照片作者、原始連結、授權及修改說明列於網站住宿資料與 `data/manifest.json`
- **字型**：Noto Serif CJK TC 衍生 BI Serif TC、Tinos，詳見 `assets/fonts/` 內的授權與來源文件
- **品牌與插畫**：ReviewLens 專題設計素材

第三方資料、照片及字型保有各自授權；本 README 不將所有素材一律宣告為開源授權。

## 團隊

東吳大學人工智慧概論 B08 組 · 資料前處理與檢索、Embedding 與分群、面向情緒分析、摘要與 RAG、實驗評估、網站與成果整合。

## English overview

ReviewLens is an academic prototype for exploring multiple perspectives in historical hotel reviews. It combines multilingual embeddings, hierarchical clustering, aspect-level sentiment analysis, generated summaries, controversy candidates and offline RAG evaluation. The public V1.4 website covers 20 hotels in Taipei City, 16,526 cleaned reviews and 58,398 chunks. It provides interactive exploration, comparison, local favorites and lookup of existing findings and evidence IDs. It does not provide live generative AI answers, real-time booking services or hotel-quality rankings. Research results are sample-based and should be interpreted within their stated limitations.

