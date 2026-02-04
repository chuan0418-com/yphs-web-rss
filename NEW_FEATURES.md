# 🆕 新功能使用指南

## 📋 新增功能

### 1. ✨ 多類別合併訂閱
可以一次訂閱多個公告類別，或訂閱所有類別。

### 2. 📰 自動擷取文章內文
RSS Feed 可以包含完整的文章內容，不只是標題。

---

## 🎯 功能 1: 多類別合併

### 訂閱所有公告

使用 `category=all` 參數:

```
https://your-script-url/exec?category=all
```

這會包含所有 6 個分類的公告:
- 永平快訊
- 行政公告
- 榮譽榜
- 學生活動區
- 教師進修公告
- 人事室公告

### 訂閱多個指定類別

使用逗號分隔多個類別:

```
https://your-script-url/exec?category=news,admin,honors
```

**可用的類別代碼:**
- `news` - 永平快訊
- `admin` - 行政公告
- `honors` - 榮譽榜
- `activities` - 學生活動區
- `training` - 教師進修公告
- `personnel` - 人事室公告

### 範例組合

**學生常用:**
```
?category=news,activities,honors
```
包含：永平快訊 + 學生活動區 + 榮譽榜

**教師常用:**
```
?category=admin,training,personnel
```
包含：行政公告 + 教師進修公告 + 人事室公告

**家長常用:**
```
?category=news,activities
```
包含：永平快訊 + 學生活動區

---

## 📖 功能 2: 自動擷取內文

### 基本用法

加上 `content=true` 參數:

```
https://your-script-url/exec?category=news&content=true
```

這會自動抓取每篇公告的完整內容，並包含在 RSS Feed 中。

### ⚠️ 重要注意事項

**執行時間:**
- 不含內文: ~5 秒
- 含內文 (10篇): ~15-20 秒
- 含內文 (50篇): 可能超過 Google Apps Script 的 30 秒限制

**建議設定:**
1. 單一類別 + 擷取內文 ✅ 推薦
2. 2-3 個類別 + 擷取內文 ⚠️ 可用
3. 所有類別 + 擷取內文 ❌ 不建議 (會超時)

### 限制擷取數量

使用 `contentLimit` 參數控制最多擷取幾篇:

```
?category=news&content=true&contentLimit=5
```

這會只擷取前 5 篇公告的內文。

**預設值:** 10 篇  
**建議值:**
- 單一類別: 10-15 篇
- 多個類別: 5-8 篇
- 所有類別: 不建議擷取內文

### 不同需求的推薦設定

#### 想要最新且詳細的內容
```
?category=news&content=true&contentLimit=10
```
✅ 最佳體驗

#### 想要多個類別但有內文
```
?category=news,admin&content=true&contentLimit=5
```
⚠️ 執行時間較長，但可行

#### 想要所有類別的最新消息
```
?category=all
```
✅ 不擷取內文，只顯示標題和發布單位

---

## 🔧 完整參數說明

| 參數 | 說明 | 範例 | 預設值 |
|------|------|------|--------|
| `category` | 分類代碼 | `news` 或 `news,admin` 或 `all` | `news` |
| `content` | 是否擷取內文 | `true` 或 `false` | `false` |
| `contentLimit` | 最多擷取幾篇內文 | `5`, `10`, `15` | `10` |
| `nocache` | 強制更新不用快取 | `true` 或 `false` | `false` |

---

## 💡 實際使用範例

### 範例 1: 學生日常訂閱
```
# Feed 1: 重要公告 (含內文)
?category=news&content=true&contentLimit=10

# Feed 2: 學生活動 (標題即可)
?category=activities

# Feed 3: 榮譽榜 (標題即可)
?category=honors
```

### 範例 2: 教師工作訂閱
```
# Feed 1: 行政公告 (含內文)
?category=admin&content=true&contentLimit=8

# Feed 2: 教師進修 (標題即可)
?category=training

# Feed 3: 人事公告 (標題即可)
?category=personnel
```

### 範例 3: 家長簡單訂閱
```
# 單一 Feed: 學校所有公告
?category=all
```

### 範例 4: 完整監控
```
# Feed 1: 快訊+行政 (含內文)
?category=news,admin&content=true&contentLimit=5

# Feed 2: 其他分類 (標題即可)
?category=honors,activities,training,personnel
```

---

## ⚡ 效能優化建議

### 1. 使用快取
預設會快取 30 分鐘，不需要每次都抓取。

### 2. 設定定時觸發器
在 Apps Script 中設定 `warmCache()` 定時執行:
- **建議間隔:** 每 1-2 小時
- **最佳時段:** 上班/上課時間

### 3. 分散 Feed
不要把所有類別+內文都塞在一個 Feed 中:

❌ 不推薦:
```
?category=all&content=true
```
會超時且快取效果差

✅ 推薦:
```
# 分成多個 Feed
?category=news&content=true
?category=admin
?category=activities
```

### 4. RSS 閱讀器設定
- 更新間隔: 1-2 小時
- 不要設定太頻繁 (避免浪費配額)

---

## 🐛 故障排除

### 問題 1: 執行超時
**症狀:** Feed 無法載入，顯示錯誤

**原因:** 擷取太多內文，超過 30 秒限制

**解決:**
1. 減少 `contentLimit` 參數
2. 減少類別數量
3. 將 `content=true` 改為 `content=false`

### 問題 2: 內文顯示不完整
**症狀:** 只顯示部分內文

**原因:** 學校網站的 HTML 結構變更

**解決:**
1. 查看執行記錄確認錯誤
2. 可能需要調整 `fetchArticleContent` 函數
3. 暫時使用 `content=false` 只顯示標題

### 問題 3: 合併 Feed 順序混亂
**症狀:** 文章順序不是按時間排列

**原因:** 部分公告沒有正確的發布日期

**解決:**
- 腳本會自動按日期排序
- 沒有日期的會用當前時間
- 通常不影響使用

---

## 📊 快取機制說明

### 快取鍵值規則

```
feed_{category}_{content}
```

範例:
- `feed_news_false` - 永平快訊 (不含內文)
- `feed_news_true` - 永平快訊 (含內文)
- `feed_all_false` - 所有公告 (不含內文)
- `feed_news,admin_false` - 合併類別 (不含內文)

### 快取時間

- **一般 Feed:** 30 分鐘
- **文章內文:** 2 小時 (內文較少變動)

### 手動清除快取

```
https://your-script-url/exec?category=clearcache
```

---

## 🎨 進階自訂

### 調整內文長度限制

找到這行:
```javascript
if (content.length > 2000) {
  content = content.substring(0, 2000) + '...';
}
```

改成:
```javascript
if (content.length > 5000) {  // 增加到 5000 字
  content = content.substring(0, 5000) + '...';
}
```

### 調整抓取延遲

找到:
```javascript
Utilities.sleep(500);  // 0.5 秒
```

改成:
```javascript
Utilities.sleep(1000);  // 1 秒 (更保守)
```

### 調整最大公告數量

找到:
```javascript
let limitedAnnouncements = allAnnouncements.slice(0, 50);
```

改成你想要的數量。

---

## 🔒 配額使用

### Google Apps Script 配額

**免費版:**
- 每日執行時間: 90 分鐘
- 單次執行時間: 30 秒
- URL Fetch 呼叫: 20,000 次/天

**影響:**
- 不含內文: 1-2 個 URL Fetch
- 含內文 (10篇): 11-12 個 URL Fetch
- 如果設定定時觸發器，注意總使用量

**建議:**
1. 優先使用快取
2. 定時觸發器設定適當間隔
3. 監控配額使用情況

---

## 📱 行動裝置最佳化

### iOS (Reeder, NetNewsWire)
```
# 建議使用含內文的 Feed
?category=news&content=true&contentLimit=10
```
可以離線閱讀完整內容

### Android (Feedly, FeedMe)
```
# 建議分開訂閱
?category=news&content=true
?category=activities
```
效能更好

---

## 🎯 總結建議

### 最簡單的設定 (推薦新手)
```
訂閱單一 Feed:
?category=all

不用煩惱參數，就能看到所有公告標題
```

### 最實用的設定 (推薦一般使用)
```
訂閱 2-3 個 Feed:
?category=news&content=true&contentLimit=10
?category=activities
?category=honors

重要的有內文，其他只看標題
```

### 最完整的設定 (進階使用者)
```
訂閱多個 Feed:
?category=news&content=true&contentLimit=8
?category=admin&content=true&contentLimit=8
?category=activities,honors
?category=training,personnel

根據需求精細調整
```

---

**有問題嗎?** 

先檢查:
1. 執行記錄 (Apps Script 編輯器)
2. 測試不同參數組合
3. 確認學校網站可正常訪問

**需要幫助?** 參考 [README.md](README.md) 的完整說明
