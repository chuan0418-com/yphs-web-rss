# 🎯 使用範例與 URL 配置

## 📋 快速參考表

將 `YOUR_SCRIPT_URL` 替換成你的 Google Apps Script 部署 URL

### 基本單一分類

| 分類 | URL | 說明 |
|------|-----|------|
| 永平快訊 | `YOUR_SCRIPT_URL?category=news` | 學校重要快訊 |
| 行政公告 | `YOUR_SCRIPT_URL?category=admin` | 行政相關公告 |
| 榮譽榜 | `YOUR_SCRIPT_URL?category=honors` | 學生競賽得獎 |
| 學生活動 | `YOUR_SCRIPT_URL?category=activities` | 學生活動訊息 |
| 教師進修 | `YOUR_SCRIPT_URL?category=training` | 教師研習資訊 |
| 人事公告 | `YOUR_SCRIPT_URL?category=personnel` | 人事相關公告 |

### 進階功能 (v2.0)

| 功能 | URL 範例 | 說明 |
|------|---------|------|
| 所有公告 | `YOUR_SCRIPT_URL?category=all` | 合併所有分類 |
| 多類別合併 | `YOUR_SCRIPT_URL?category=news,admin,honors` | 選擇性合併 |
| 含完整內文 | `YOUR_SCRIPT_URL?category=news&content=true` | 自動擷取文章內容 |
| 限制內文數量 | `YOUR_SCRIPT_URL?category=news&content=true&contentLimit=5` | 只抓前5篇內文 |
| 強制更新 | `YOUR_SCRIPT_URL?category=news&nocache=true` | 不使用快取 |

---

## 👥 使用情境範例

### 情境 1: 高中生 (學業為重)

**需求:** 關注學校快訊、學生活動、榮譽榜

**推薦配置:**

```
訂閱 3 個 Feed:

Feed 1: 永平快訊 (含內文，方便快速了解)
YOUR_SCRIPT_URL?category=news&content=true&contentLimit=10

Feed 2: 學生活動 + 榮譽榜 (合併，標題即可)
YOUR_SCRIPT_URL?category=activities,honors

Feed 3: 行政公告 (選讀)
YOUR_SCRIPT_URL?category=admin
```

**RSS 閱讀器設定:**
- 更新間隔: 2 小時
- 通知: Feed 1 開啟通知

---

### 情境 2: 國中生 (課外活動積極)

**需求:** 主要關注學生活動和競賽資訊

**推薦配置:**

```
訂閱 2 個 Feed:

Feed 1: 學生活動 (含內文)
YOUR_SCRIPT_URL?category=activities&content=true&contentLimit=10

Feed 2: 榮譽榜 + 快訊 (合併)
YOUR_SCRIPT_URL?category=honors,news
```

**RSS 閱讀器設定:**
- 更新間隔: 3 小時
- 通知: Feed 1 開啟通知

---

### 情境 3: 家長 (關注孩子學習環境)

**需求:** 了解學校重要消息和活動

**推薦配置:**

```
訂閱 2 個 Feed:

Feed 1: 快訊 + 活動 (含內文)
YOUR_SCRIPT_URL?category=news,activities&content=true&contentLimit=8

Feed 2: 行政公告 (標題即可)
YOUR_SCRIPT_URL?category=admin
```

**RSS 閱讀器設定:**
- 更新間隔: 4 小時
- 通知: Feed 1 開啟通知

---

### 情境 4: 教師 (工作需求)

**需求:** 行政公告、教師進修、人事資訊

**推薦配置:**

```
訂閱 3 個 Feed:

Feed 1: 行政公告 (含內文，重要)
YOUR_SCRIPT_URL?category=admin&content=true&contentLimit=10

Feed 2: 教師進修 (含內文)
YOUR_SCRIPT_URL?category=training&content=true&contentLimit=5

Feed 3: 人事公告 + 快訊 (合併)
YOUR_SCRIPT_URL?category=personnel,news
```

**RSS 閱讀器設定:**
- 更新間隔: 1 小時 (上班時間)
- 通知: Feed 1, 2 開啟通知

---

### 情境 5: 行政人員 (全面監控)

**需求:** 所有類別的公告都要掌握

**推薦配置:**

```
訂閱 2 個 Feed:

Feed 1: 重要公告 (含內文)
YOUR_SCRIPT_URL?category=news,admin&content=true&contentLimit=8

Feed 2: 所有其他公告 (標題檢視)
YOUR_SCRIPT_URL?category=honors,activities,training,personnel
```

**RSS 閱讀器設定:**
- 更新間隔: 30 分鐘
- 通知: 全部開啟

---

### 情境 6: 簡單使用者 (不想複雜設定)

**需求:** 一個 Feed 看所有公告

**推薦配置:**

```
訂閱 1 個 Feed:

所有公告 (標題列表)
YOUR_SCRIPT_URL?category=all
```

**RSS 閱讀器設定:**
- 更新間隔: 2 小時
- 通知: 關閉 (有空再看)

---

## 🔧 進階配置技巧

### 技巧 1: 根據時段調整更新頻率

**概念:** 上課/上班時間頻繁更新，其他時間降低頻率

**實作:**
- 多數 RSS 閱讀器不支援時段設定
- 替代方案: 建立兩個相同的訂閱
  - 訂閱 A: 上課日使用
  - 訂閱 B: 假日使用
  - 手動切換啟用/停用

### 技巧 2: 分層訂閱策略

**概念:** 重要的看內文，次要的看標題

```
第一層 (必看，含內文):
?category=news&content=true&contentLimit=10

第二層 (重要，標題):
?category=admin,activities

第三層 (選看，標題):
?category=honors,training,personnel
```

### 技巧 3: 使用資料夾分類

在 RSS 閱讀器中建立資料夾結構:

```
永平高中/
├─ 必看/
│  ├─ 永平快訊 (含內文)
│  └─ 學生活動 (含內文)
├─ 重要/
│  ├─ 行政公告
│  └─ 榮譽榜
└─ 選看/
   ├─ 教師進修
   └─ 人事公告
```

### 技巧 4: 關鍵字過濾

在支援過濾的 RSS 閱讀器中設定:

```
重點關注關鍵字:
- "重要"
- "緊急"
- "截止"
- "報名"
- 你的班級 (如 "301")

自動標記為已讀:
- "轉知"
- "檢送"
```

---

## 📱 不同平台的最佳配置

### iOS (iPhone/iPad)

**推薦 App:** Reeder, NetNewsWire, Fiery Feeds

**最佳配置:**
```
含內文的 Feed (方便離線閱讀)
?category=news&content=true&contentLimit=10
?category=activities&content=true&contentLimit=8

標題 Feed (快速瀏覽)
?category=admin,honors
```

**設定建議:**
- 開啟背景更新
- 下載內文供離線閱讀
- 使用 iCloud 同步

---

### Android

**推薦 App:** Feedly, FeedMe, Inoreader

**最佳配置:**
```
混合策略:
?category=news&content=true&contentLimit=8
?category=admin
?category=activities,honors
```

**設定建議:**
- 僅 WiFi 環境更新
- 快取圖片
- 啟用通知

---

### Windows/Mac 桌面

**推薦軟體:** 
- Windows: FeedReader, RSS Guard
- Mac: NetNewsWire, Reeder

**最佳配置:**
```
多個詳細 Feed (螢幕大，方便閱讀)
?category=news&content=true&contentLimit=15
?category=admin&content=true&contentLimit=10
?category=activities&content=true&contentLimit=10
?category=honors
?category=training
?category=personnel
```

**設定建議:**
- 30-60 分鐘更新一次
- 開啟桌面通知
- 全螢幕閱讀模式

---

### 網頁版 (Feedly, Inoreader)

**最佳配置:**
```
簡化配置 (跨裝置同步)
?category=all
或
?category=news,admin,activities
```

**設定建議:**
- 使用標籤管理
- 建立關鍵字提醒
- 啟用郵件摘要

---

## 🎨 視覺化配置範例

### 範例 A: 極簡配置
```
┌─────────────────────────┐
│  永平高中所有公告        │
│  ?category=all          │
│                         │
│  ✓ 一個 Feed 全搞定     │
│  ✓ 標題快速瀏覽         │
│  ✓ 點擊看完整內容       │
└─────────────────────────┘
```

### 範例 B: 均衡配置
```
┌─────────────────────────┐
│  快訊 + 活動 (含內文)    │
│  ?category=news,        │
│  activities&content=    │
│  true&contentLimit=8    │
└─────────────────────────┘
┌─────────────────────────┐
│  其他公告 (標題)         │
│  ?category=admin,       │
│  honors,training,       │
│  personnel              │
└─────────────────────────┘
```

### 範例 C: 完整配置
```
┌─────────────────────────┐
│  永平快訊 (含內文)       │
│  ?category=news&        │
│  content=true           │
└─────────────────────────┘
┌─────────────────────────┐
│  行政公告 (含內文)       │
│  ?category=admin&       │
│  content=true           │
└─────────────────────────┘
┌─────────────────────────┐
│  學生活動 (標題)         │
│  ?category=activities   │
└─────────────────────────┘
┌─────────────────────────┐
│  榮譽榜 (標題)           │
│  ?category=honors       │
└─────────────────────────┘
┌─────────────────────────┐
│  教師進修 (標題)         │
│  ?category=training     │
└─────────────────────────┘
┌─────────────────────────┐
│  人事公告 (標題)         │
│  ?category=personnel    │
└─────────────────────────┘
```

---

## 🔗 URL 產生器

手動組合參數太麻煩? 使用這個表格:

| 你想要... | 參數 | 範例 |
|----------|------|------|
| 單一類別 | `category=XXX` | `?category=news` |
| 多個類別 | `category=X,Y,Z` | `?category=news,admin` |
| 所有類別 | `category=all` | `?category=all` |
| + 含內文 | `&content=true` | `?category=news&content=true` |
| + 限制篇數 | `&contentLimit=N` | `&contentLimit=5` |
| + 強制更新 | `&nocache=true` | `&nocache=true` |

**組合範例:**
```
基礎 URL: https://script.google.com/.../exec

1. 永平快訊:
   ?category=news

2. 快訊+活動:
   ?category=news,activities

3. 快訊 (含5篇內文):
   ?category=news&content=true&contentLimit=5

4. 所有公告:
   ?category=all

5. 所有 (強制更新):
   ?category=all&nocache=true
```

---

## 💡 最佳實踐建議

### ✅ 推薦做法

1. **分層訂閱** - 重要的含內文，次要的看標題
2. **合理更新頻率** - 1-4 小時，不要太頻繁
3. **使用資料夾** - 在閱讀器中分類管理
4. **開啟通知** - 只對最重要的 Feed 開啟
5. **定期清理** - 標記已讀，避免累積

### ❌ 避免做法

1. **全部含內文** - 會導致執行超時
2. **過度頻繁更新** - 10 分鐘以下沒必要
3. **太多 Feed** - 超過 10 個會難以管理
4. **從不清理** - 及時標記已讀
5. **忽視分類** - 善用閱讀器的組織功能

---

## 🆘 常見問題

### Q: 我應該訂閱幾個 Feed?

**A:** 建議 2-5 個
- 1 個: 太簡化，可能錯過重要資訊
- 2-3 個: 最佳平衡 ✅
- 4-5 個: 適合需要完整資訊的人
- 6+ 個: 可能太多，難以管理

### Q: 含內文好還是不含好?

**A:** 取決於閱讀習慣
- 含內文: 適合離線閱讀、完整閱讀
- 不含內文: 適合快速瀏覽、行動裝置

### Q: 更新頻率設定多少?

**A:** 建議值
- 重要 Feed: 1-2 小時
- 一般 Feed: 2-4 小時
- 選看 Feed: 4-8 小時

---

**需要更多幫助?**

- 📖 [完整說明](README.md)
- 🆕 [新功能指南](NEW_FEATURES.md)
- ⚡ [快速入門](QUICKSTART.md)
