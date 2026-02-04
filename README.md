# 永平高中公告 RSS Feed 使用說明
***NOTICE: 本專案之文件皆完全由 Claude.ai 生成***

## 🆕 最新更新 (v2.0)

### 新增功能
1. ✨ **多類別合併訂閱** - 可以一次訂閱多個類別，或訂閱所有公告
2. 📰 **自動擷取文章內文** - RSS Feed 可包含完整文章內容

詳細說明請看 → [NEW_FEATURES.md](NEW_FEATURES.md)

---

## 📋 功能說明

這個 Google Apps Script 可以將永平高中網站的各類公告轉換成標準的 RSS 2.0 格式,讓你可以透過 RSS 閱讀器訂閱學校公告。

支援的公告類別:
- ✅ 永平快訊
- ✅ 行政公告  
- ✅ 榮譽榜
- ✅ 學生活動區
- ✅ 教師進修公告
- ✅ 人事室公告

## 🚀 部署步驟

### 1. 建立 Google Apps Script 專案

1. 前往 [Google Apps Script](https://script.google.com/)
2. 點擊「新專案」
3. 將專案命名為「永平高中RSS」

### 2. 貼上程式碼

1. 刪除預設的 `function myFunction()` 程式碼
2. 將 `yphs_rss.gs` 的完整內容貼上
3. 點擊「儲存」圖示 (💾)

### 3. 部署為 Web App

1. 點擊右上角「部署」→「新增部署作業」
2. 選擇類型為「網路應用程式」
3. 設定如下:
   - **說明**: 永平高中 RSS Feed
   - **執行身分**: 我 (你的帳號)
   - **具有應用程式存取權的使用者**: 任何人
4. 點擊「部署」
5. 授權應用程式 (第一次需要授權)
6. **複製「網路應用程式網址」** - 這就是你的 RSS Feed 基礎 URL

### 4. 測試部署

部署後你會得到一個類似這樣的 URL:
```
https://script.google.com/macros/s/AKfycby.../exec
```

在瀏覽器中測試:
- 基礎 URL: `https://script.google.com/.../exec`
- 永平快訊: `https://script.google.com/.../exec?category=news`
- 行政公告: `https://script.google.com/.../exec?category=admin`

## 📡 RSS Feed URL 格式

基礎 URL: `https://script.google.com/macros/s/YOUR_SCRIPT_ID/exec`

各分類的 Feed URL:

| 分類 | Category 參數 | 完整 URL 範例 |
|-----|--------------|--------------|
| 永平快訊 | `news` | `YOUR_BASE_URL?category=news` |
| 行政公告 | `admin` | `YOUR_BASE_URL?category=admin` |
| 榮譽榜 | `honors` | `YOUR_BASE_URL?category=honors` |
| 學生活動區 | `activities` | `YOUR_BASE_URL?category=activities` |
| 教師進修公告 | `training` | `YOUR_BASE_URL?category=training` |
| 人事室公告 | `personnel` | `YOUR_BASE_URL?category=personnel` |

## 🔍 測試與除錯

### 手動測試

在 Apps Script 編輯器中:
1. 選擇函數 `testFeed`
2. 點擊「執行」
3. 查看「執行記錄」看是否能正確抓取公告

### 檢查 Feed 是否正常

方法 1: 瀏覽器
- 直接在瀏覽器開啟 Feed URL
- 應該會看到 XML 格式的內容

方法 2: RSS 驗證器
- 使用 [W3C Feed Validator](https://validator.w3.org/feed/)
- 輸入你的 Feed URL 檢查格式是否正確

## 📱 使用 RSS 閱讀器訂閱

### 推薦的 RSS 閱讀器

**手機 App:**
- iOS: Reeder, NetNewsWire, Feedly
- Android: Feedly, Inoreader, FeedMe

**網頁版:**
- [Feedly](https://feedly.com/)
- [Inoreader](https://www.inoreader.com/)
- [The Old Reader](https://theoldreader.com/)

**桌面軟體:**
- NetNewsWire (Mac)
- FeedReader (Windows)

### 訂閱步驟 (以 Feedly 為例)

1. 註冊/登入 Feedly
2. 點擊「Add Content」
3. 貼上你的 Feed URL
4. 選擇要加入的分類
5. 點擊「Follow」

## ⚙️ 進階設定

### 調整公告數量限制

預設每個 Feed 最多顯示 20 筆公告。若要調整:

找到這行:
```javascript
const limitedAnnouncements = announcements.slice(0, 20);
```

改成你想要的數量,例如 50 筆:
```javascript
const limitedAnnouncements = announcements.slice(0, 50);
```

### 自訂更新頻率

RSS Feed 是即時生成的,每次訪問都會重新抓取網站內容。

若要降低對學校網站的負載,可以:
1. 在 RSS 閱讀器中設定更新間隔 (建議 1-4 小時)
2. 使用 Google Apps Script 的觸發器定時快取結果

### 加入快取機制 (選用)

為了提升效能和降低學校網站負載,可以加入快取:

```javascript
// 在檔案開頭加入
const cache = CacheService.getScriptCache();
const CACHE_TIME = 3600; // 快取 1 小時

function getCachedFeed(category) {
  const cacheKey = `feed_${category}`;
  const cached = cache.get(cacheKey);
  
  if (cached) {
    return cached;
  }
  
  // 原本的抓取邏輯...
  const feed = generateRssFeed(...);
  
  cache.put(cacheKey, feed, CACHE_TIME);
  return feed;
}
```

## 🐛 常見問題

### Q: Feed URL 無法訪問?
A: 確認部署設定中「具有應用程式存取權的使用者」選擇「任何人」

### Q: Feed 內容是空的?
A: 
1. 執行 `testFeed()` 函數檢查是否能抓到資料
2. 檢查學校網站 URL 是否有變更
3. 查看執行記錄中的錯誤訊息

### Q: 某些分類無法正常運作?
A: 部分分類的 URL 可能需要調整。修改 `CATEGORIES` 物件中對應的 `url` 和 `param` 值。

### Q: 如何找到正確的分類 URL?
A:
1. 前往永平高中網站首頁
2. 點擊想要的分類 (例如「榮譽榜」)
3. 複製瀏覽器網址列的 URL
4. 將 URL 更新到腳本的 `CATEGORIES` 設定中

### Q: 如何更新腳本?
A:
1. 修改 Apps Script 程式碼
2. 儲存
3. 點擊「部署」→「管理部署作業」
4. 點擊既有部署的編輯圖示
5. 選擇「新版本」
6. 點擊「部署」

## 🔒 隱私與安全

- 此腳本完全在你的 Google Apps Script 環境中執行
- 不會收集或儲存任何使用者資料
- RSS Feed 是公開的,任何擁有 URL 的人都可以訂閱
- 如需私密訂閱,可修改部署設定限制存取權限

## 📝 授權

此腳本為開源專案,可自由使用和修改。

## 🤝 貢獻

如發現問題或有改進建議:
1. 檢查學校網站結構是否有變更
2. 修改解析邏輯以符合新的 HTML 結構
3. 測試確認運作正常

## 📞 技術支援

如遇到技術問題:
1. 先查看「執行記錄」中的錯誤訊息
2. 執行 `testFeed()` 函數確認資料抓取狀況  
3. 檢查學校網站是否可正常訪問
4. 確認 Google Apps Script 服務狀態

---

**最後更新:** 2026-02-04
**版本:** 1.0.0
